/**
 * LojasAdminService — o que o admin muda numa loja já cadastrada (tela Unidades, 15/12/2026).
 *
 * Propósito: trocar o e-mail de entrada do dono e excluir a loja.
 * Contexto: PATCH /stores/admin/:id/owner-email e POST /stores/admin/:id/delete (StoresController). A lista e o
 *   liga/desliga continuam no StoresService.
 * Regras importantes:
 *  - O e-mail é o LOGIN do dono (User.email), não o comercial da loja (Store.email, que a loja edita). Dono de mais de
 *    uma unidade muda em todas. A senha continua; as sessões caem (se a loja mudou de mão, quem saiu não fica dentro) e
 *    a pessoa é avisada no e-mail novo. O aviso que não sai não desfaz a troca: volta `avisoEnviado: false`.
 *  - Excluir é soft delete: os carros saem do ar, todo mundo sai da unidade (tirarDaUnidade, a mesma regra da Equipe:
 *    quem só tinha esta perde a conta) e o CNPJ e os e-mails ficam livres pra um cadastro novo. Tudo leva a mesma data
 *    em deletedAt, e o CNPJ e os e-mails arquivados guardam o valor antigo: dá pra trazer de volta pelo banco.
 *  - As duas ações ficam no AuditLog (quem, quando, de onde), na mesma transação. E-mail sempre mascarado.
 * Segurança: só admin (RoleGuard + @Roles na rota). Nada de e-mail, CPF ou CNPJ no log.
 */
import { ConflictException, Inject, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

import { enderecoDoSite } from "../../common/endereco-do-site";
import { emailSemDono } from "../../common/logging/log-sem-segredo";
import type { QuemFez } from "../../common/quem-fez";
import { travar } from "../../common/trava";
import { PrismaService } from "../../prisma/prisma.service";
import { EMAIL_SERVICE, IEmailService } from "../email/email.interface";
import { tirarDaUnidade } from "../employees/tirar-da-unidade";
import { emailEntradaMudou } from "./email-entrada-mudou";

/** Loja grande (muitos carros e gente) passa dos 5 s padrão da transação. */
const TEMPO_DA_EXCLUSAO = { timeout: 25_000, maxWait: 10_000 };

@Injectable()
export class LojasAdminService {
  private readonly logger = new Logger(LojasAdminService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    @Inject(EMAIL_SERVICE) private readonly email: IEmailService,
  ) {}

  async trocarEmailDoDono(
    storeId: string,
    emailNovo: string,
    quem: QuemFez,
  ): Promise<{ email: string; avisoEnviado: boolean }> {
    const site = enderecoDoSite(this.config, this.logger); // sem ele o aviso não tem link: falha antes de mudar
    const email = emailNovo.trim().toLowerCase();

    const loja = await this.prisma.store.findFirst({
      where: { id: storeId, deletedAt: null },
      select: {
        name: true,
        city: true,
        state: true,
        members: {
          where: { role: "lojista", deletedAt: null, user: { deletedAt: null } },
          orderBy: { createdAt: "asc" },
          take: 1,
          select: { user: { select: { id: true, email: true } } },
        },
      },
    });
    if (!loja) throw this.naoAchou();
    const dono = loja.members[0]?.user;
    if (!dono) {
      throw new ConflictException({
        code: "STORE_WITHOUT_OWNER",
        message: "Essa loja está sem dono.",
      });
    }
    if (dono.email === email) return { email, avisoEnviado: false };

    const ocupado = await this.prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (ocupado) {
      throw new ConflictException({
        code: "EMAIL_IN_USE",
        message: "Esse e-mail já tem conta na Flashcar.",
      });
    }

    // dois pedidos com o mesmo e-mail ao mesmo tempo: o único do banco segura o segundo (409 no filtro de erros)
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: dono.id }, data: { email } });
      await tx.session.updateMany({
        where: { userId: dono.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      // convite aberto de outra unidade pra essa pessoa vai junto: o link confere o e-mail com o da conta
      await tx.storeInvite.updateMany({
        where: { email: dono.email, usedAt: null, canceledAt: null },
        data: { email },
      });
      await tx.auditLog.create({
        data: {
          actorId: quem.id,
          action: "store.owner_email_changed",
          resource: "User",
          resourceId: dono.id,
          before: { email: emailSemDono(dono.email) },
          after: { email: emailSemDono(email), storeId },
          correlationId: quem.correlationId,
          ip: quem.ip,
          userAgent: quem.userAgent,
        },
      });
    });
    this.logger.log({ msg: "store.owner_email_changed", storeId, userId: dono.id, by: quem.id });

    try {
      await this.email.send({
        to: email,
        ...emailEntradaMudou({ loja: `${loja.name} (${loja.city}/${loja.state})`, site }),
      });
      return { email, avisoEnviado: true };
    } catch (err) {
      this.logger.error(`Aviso da troca de e-mail não saiu (loja ${storeId}): ${String(err)}`);
      return { email, avisoEnviado: false };
    }
  }

  async excluir(storeId: string, quem: QuemFez): Promise<void> {
    const agora = new Date();
    const total = await this.prisma.$transaction(async (tx) => {
      await travar(tx, `loja:${storeId}`); // dois toques em Excluir: o segundo já não acha a loja
      const loja = await tx.store.findFirst({ where: { id: storeId, deletedAt: null } });
      if (!loja) throw this.naoAchou();
      const equipe = await tx.storeMember.findMany({
        where: { storeId, deletedAt: null },
        include: { user: true },
      });

      await tx.listing.updateMany({
        where: { deletedAt: null, vehicle: { storeId } },
        data: { deletedAt: agora },
      });
      const carros = await tx.vehicle.updateMany({
        where: { storeId, deletedAt: null },
        data: { deletedAt: agora },
      });
      for (const { user, ...vinculo } of equipe) {
        await tirarDaUnidade(tx, { user, vinculo }, agora);
      }
      await tx.store.update({
        where: { id: storeId },
        data: { deletedAt: agora, cnpj: `${loja.cnpj}+deleted-${agora.getTime()}` },
      });

      const resumo = { carros: carros.count, pessoas: equipe.length };
      await tx.auditLog.create({
        data: {
          actorId: quem.id,
          action: "store.deleted",
          resource: "Store",
          resourceId: storeId,
          before: {
            name: loja.name,
            city: loja.city,
            state: loja.state,
            cnpj: loja.cnpj,
            sellingStatus: loja.sellingStatus,
            ...resumo,
          },
          correlationId: quem.correlationId,
          ip: quem.ip,
          userAgent: quem.userAgent,
        },
      });
      return resumo;
    }, TEMPO_DA_EXCLUSAO);
    this.logger.log({ msg: "store.deleted", storeId, ...total, by: quem.id });
  }

  private naoAchou(): NotFoundException {
    return new NotFoundException({ code: "STORE_NOT_FOUND", message: "Loja não encontrada." });
  }
}
