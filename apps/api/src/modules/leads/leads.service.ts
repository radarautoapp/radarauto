/**
 * LeadsService
 *
 * Engine de leads: cada interessado (usuário logado) acumula sinais de
 * comportamento por anúncio (Lead único por listing × visitante). Cada evento
 * (view, tempo, favorito, contato) atualiza o Lead e recalcula o score.
 *
 * O score (COLD/WARM/HOT) vem de lead-score.ts (lógica pura, testável).
 */
import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { UserRole } from "@prisma/client";

import { SafeUser } from "../auth/auth.service";

import { veAsVisitas } from "../../common/papeis-da-loja";
import { paywallLigado, temAcessoCompleto } from "../../common/paywall";
import { garantirQueCompra } from "../../common/quem-compra";
import { filtroDosCarrosQueVe } from "../../common/quem-mexe-no-carro";
import { travar } from "../../common/trava";
import { PrismaService } from "../../prisma/prisma.service";
import { computeLeadPoints, computeLeadScore } from "./lead-score";

/** Teto de um envio de tempo de tela (30 min): aba esquecida aberta ou número inventado não viram interesse. */
const TEMPO_MAXIMO = 30 * 60;

/** Eventos que alimentam o engine. */
export type LeadEvent =
  | { type: "view" }
  | { type: "time"; seconds: number }
  | { type: "favorite"; value: boolean }
  | { type: "contact"; channel: "whatsapp" | "telegram" };

@Injectable()
export class LeadsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Registra um evento de comportamento do usuário em um anúncio, fazendo
   * upsert do Lead e recalculando o score. Best-effort: não deve quebrar a
   * navegação do usuário (o controller decide como tratar erros).
   */
  async track(user: SafeUser, vehicleId: string, event: LeadEvent): Promise<void> {
    // Só o comprador gera lead: loja (lojista/funcionário) não compra (403) e o admin olhando a
    // vitrine não vira interessado (common/quem-compra.ts).
    garantirQueCompra(user);
    if (user.role !== UserRole.revendedor) return;
    // Resolve o listing a partir do vehicleId (a UI conhece o veículo).
    const listing = await this.prisma.listing.findFirst({
      where: { vehicleId, deletedAt: null },
      select: { id: true, createdById: true },
    });
    if (!listing) {
      throw new NotFoundException({
        code: "LISTING_NOT_FOUND",
        message: "Anúncio não encontrado.",
      });
    }

    // O lead é único por (listing × visitante). visitorId = id do usuário logado.
    // Um evento por vez (common/trava.ts): o toque no WhatsApp e o tempo de tela chegam juntos quando a pessoa sai da
    // página. Sem a trava os dois liam o mesmo estado e o segundo gravava por cima: o interessado perdia o "clicou
    // no WhatsApp", o primeiro contato podia criar dois registros e o contador de favoritos inflava (15/12/2026).
    await this.prisma.$transaction(async (tx) => {
      await travar(tx, `interessado:${listing.id}:${user.id}`);
      const existing = await tx.lead.findFirst({
        where: { listingId: listing.id, visitorId: user.id, deletedAt: null },
      });

      const now = new Date();

      // Estado base (existente ou novo).
      const base = existing ?? {
        clicks: 0,
        avgTimeSeconds: 0,
        favorited: false,
        whatsappClicked: false,
        telegramClicked: false,
        lastSeen: now,
      };

      // Aplica o evento sobre o estado base.
      const next = {
        clicks: base.clicks,
        avgTimeSeconds: base.avgTimeSeconds,
        favorited: base.favorited,
        whatsappClicked: base.whatsappClicked,
        telegramClicked: base.telegramClicked,
        lastSeen: now, // qualquer evento atualiza a recência
      };

      switch (event.type) {
        case "view":
          next.clicks = base.clicks + 1;
          break;
        case "time":
          // acumula o tempo total na tela (não é média móvel; somatório), até TEMPO_MAXIMO por envio
          next.avgTimeSeconds =
            base.avgTimeSeconds + Math.min(TEMPO_MAXIMO, Math.max(0, Math.round(event.seconds)));
          break;
        case "favorite":
          next.favorited = event.value;
          break;
        case "contact":
          if (event.channel === "whatsapp") next.whatsappClicked = true;
          else next.telegramClicked = true;
          break;
      }

      const score = computeLeadScore({ ...next, now });

      // Favorito (14/12/2026): o contador do anúncio (Listing.favorites, que entra no ranking) só muda
      // quando o estado muda — salvar duas vezes não conta dobrado.
      if (event.type === "favorite" && next.favorited !== base.favorited) {
        await tx.listing.update({
          where: { id: listing.id },
          data: { favorites: { increment: next.favorited ? 1 : -1 } },
        });
      }

      if (existing) {
        await tx.lead.update({
          where: { id: existing.id },
          data: { ...next, score },
        });
      } else {
        await tx.lead.create({
          data: {
            listingId: listing.id,
            visitorId: user.id,
            name: user.name,
            ...next,
            score,
          },
        });
      }
    });
  }

  /**
   * Lista os veículos da loja do usuário com seus leads agrupados, para a tela
   * Visitas. Só o dono e o gestor abrem (o negociador recebe 403 NOT_ALLOWED, 14/12/2026:
   * "negociador tá conseguindo ver a aba visitas, não pode"); os dois veem todos os carros da loja.
   * Cada veículo traz um resumo (total, HOT), quem cadastrou o carro (o negociador dele, que pode ser o
   * dono ou o gestor: o filtro das Visitas é por negociador desde 14/12/2026, "vai chegar momento que tem
   * muito carro") e a lista de leads ordenada por engajamento (pontos desc).
   * Telefone: vai pros quentes e mornos (14/12/2026: "se for morno, já deve passar o contato") e pra
   * quem tentou contato; o frio fica sem. A política de privacidade avisa que o contato do interessado
   * vai pra loja anunciante.
   */
  async listForStore(user: SafeUser) {
    if (!user.storeId) {
      throw new ForbiddenException({
        code: "NO_STORE",
        message: "Você não tem uma loja associada.",
      });
    }
    if (!veAsVisitas(user.role)) {
      throw new ForbiddenException({
        code: "NOT_ALLOWED",
        message: "As visitas são só do dono e do gestor da loja.",
      });
    }

    // Engine de Leads é exclusivo do plano Premium quando a cobrança está ligada
    // (common/paywall.ts; desligada desde 09/12/2026 = liberado pra todos). O acesso
    // vale para toda a loja: olhamos o plano do lojista dono (funcionário herda o da loja).
    if (paywallLigado()) {
      // o dono da unidade pelos vínculos (11/12/2026: o dono pode ter várias unidades)
      const vinculoDoDono = await this.prisma.storeMember.findFirst({
        where: { storeId: user.storeId, role: "lojista", deletedAt: null },
        select: { user: { select: { plan: true } } },
      });
      const owner = vinculoDoDono?.user ?? null;
      if (!temAcessoCompleto(owner?.plan)) {
        throw new ForbiddenException({
          code: "PREMIUM_REQUIRED",
          message: "Ver os interessados é um recurso Premium.",
        });
      }
    }

    const vehicles = await this.prisma.vehicle.findMany({
      where: {
        storeId: user.storeId,
        deletedAt: null,
        // loja inativa (o admin desligou) não recebe nome nem telefone de comprador: o site já esconde a tela, e a
        // API respondia pra quem chamasse direto (15/12/2026)
        store: { is: { sellingStatus: "APPROVED" } },
        ...filtroDosCarrosQueVe(user),
      },
      select: {
        id: true,
        brand: true,
        model: true,
        version: true,
        year: true,
        photos: true,
        price: true,
        listing: {
          select: {
            id: true,
            createdBy: { select: { id: true, name: true } },
            leads: {
              where: { deletedAt: null },
              select: {
                id: true,
                visitorId: true,
                name: true,
                score: true,
                clicks: true,
                avgTimeSeconds: true,
                favorited: true,
                whatsappClicked: true,
                telegramClicked: true,
                lastSeen: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const now = new Date();

    // O telefone vai pros quentes e mornos e pra quem tentou contato (14/12/2026); buscamos os
    // telefones desses visitantes em lote.
    const passaOContato = (l: {
      score: string;
      whatsappClicked: boolean;
      telegramClicked: boolean;
    }): boolean =>
      l.score === "HOT" || l.score === "WARM" || l.whatsappClicked || l.telegramClicked;
    const contactVisitorIds = new Set<string>();
    for (const v of vehicles) {
      for (const l of v.listing?.leads ?? []) {
        if (passaOContato(l)) contactVisitorIds.add(l.visitorId);
      }
    }
    const phoneById = new Map<string, string>();
    if (contactVisitorIds.size > 0) {
      const users = await this.prisma.user.findMany({
        where: { id: { in: Array.from(contactVisitorIds) } },
        select: { id: true, phone: true },
      });
      for (const u of users) {
        if (u.phone) phoneById.set(u.id, u.phone);
      }
    }

    const items = vehicles.map((v) => {
      const leads = (v.listing?.leads ?? [])
        .map((l) => {
          const points = computeLeadPoints({
            clicks: l.clicks,
            avgTimeSeconds: l.avgTimeSeconds,
            favorited: l.favorited,
            whatsappClicked: l.whatsappClicked,
            telegramClicked: l.telegramClicked,
            lastSeen: l.lastSeen,
            now,
          });
          return {
            id: l.id,
            name: l.name,
            phone: passaOContato(l) ? (phoneById.get(l.visitorId) ?? null) : null,
            score: l.score,
            points,
            clicks: l.clicks,
            timeSeconds: l.avgTimeSeconds,
            favorited: l.favorited,
            whatsappClicked: l.whatsappClicked,
            telegramClicked: l.telegramClicked,
            lastSeen: l.lastSeen.toISOString(),
          };
        })
        .sort((a, b) => b.points - a.points);

      const hotCount = leads.filter((l) => l.score === "HOT").length;

      return {
        vehicleId: v.id,
        brand: v.brand,
        model: v.model,
        version: v.version,
        year: v.year,
        // o preço de venda: só o dono e o gestor abrem as Visitas (14/12/2026)
        price: v.price,
        coverPhoto: v.photos[0] ?? null,
        negociador: v.listing?.createdBy
          ? { id: v.listing.createdBy.id, name: v.listing.createdBy.name }
          : null,
        totalLeads: leads.length,
        hotCount,
        leads,
      };
    });

    // Veículos com mais leads quentes primeiro; depois por total de leads.
    items.sort((a, b) => b.hotCount - a.hotCount || b.totalLeads - a.totalLeads);

    const totalLeads = items.reduce((acc, it) => acc + it.totalLeads, 0);
    const totalHot = items.reduce((acc, it) => acc + it.hotCount, 0);

    return { items, totalLeads, totalHot };
  }
}
