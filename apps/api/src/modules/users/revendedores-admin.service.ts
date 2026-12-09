/**
 * RevendedoresAdminService — a aba Revendedores do admin.
 *
 * Propósito: o admin vê quem compra na Flashcar (só o revendedor compra — common/quem-compra.ts) e
 *   ativa ou inativa a conta.
 * Regras importantes:
 *  - Só mexe em conta de revendedor (outro papel = REVENDEDOR_NOT_FOUND): loja tem o Ativo/Inativo
 *    dela em Lojistas (sellingStatus), admin não se inativa por aqui.
 *  - Inativar = `active = false` e derruba as sessões abertas (o validateSession já recusa conta
 *    inativa a cada pedido; o login responde ACCOUNT_DISABLED). Ativar = `active = true`.
 *  - A lista não leva CPF nem senha: nome, e-mail, telefone, cadastro, último acesso e quantos carros
 *    a pessoa já demonstrou interesse (leads em que ela é a visitante).
 * Lista de 20 em 20 com busca (nome ou e-mail) e filtro Ativos/Inativos (common/paginacao.ts).
 * Usado por: RevendedoresAdminController (GET /users/admin/revendedores, PATCH .../:id/active).
 */
import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma, UserRole } from "@prisma/client";

import { paginar, PaginaInfo, rodape, textoDaBusca } from "../../common/paginacao";
import { PrismaService } from "../../prisma/prisma.service";
import { RevendedoresAdminQueryDto } from "./dto/revendedores-admin-query.dto";

export interface RevendedorAdmin {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  active: boolean;
  createdAt: Date;
  /** Último uso de qualquer sessão (null = nunca entrou depois do cadastro). */
  ultimoAcesso: Date | null;
  /** Carros em que demonstrou interesse (viu, favoritou, chamou no WhatsApp). */
  interesses: number;
}

@Injectable()
export class RevendedoresAdminService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * De 20 em 20 (common/paginacao.ts), do mais novo pro mais antigo. Busca por nome ou e-mail;
   * filtro Ativos/Inativos. A contagem das pílulas respeita a busca.
   */
  async listar(query: RevendedoresAdminQueryDto = {}): Promise<
    PaginaInfo & {
      revendedores: RevendedorAdmin[];
      contagem: { todos: number; ativos: number; inativos: number };
    }
  > {
    const { page, pageSize, skip, take } = paginar(query);
    const q = textoDaBusca(query.q);
    const base: Prisma.UserWhereInput = {
      role: UserRole.revendedor,
      deletedAt: null,
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    };
    const where: Prisma.UserWhereInput =
      query.filtro === "ativos"
        ? { ...base, active: true }
        : query.filtro === "inativos"
          ? { ...base, active: false }
          : base;

    const [todos, ativos, total, usuarios] = await Promise.all([
      this.prisma.user.count({ where: base }),
      this.prisma.user.count({ where: { ...base, active: true } }),
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take,
        select: { id: true, name: true, email: true, phone: true, active: true, createdAt: true },
      }),
    ]);
    const contagem = { todos, ativos, inativos: todos - ativos };
    if (usuarios.length === 0) {
      return { ...rodape(total, page, pageSize), contagem, revendedores: [] };
    }
    const ids = usuarios.map((u) => u.id);

    const [acessos, interesses] = await Promise.all([
      this.prisma.session.groupBy({
        by: ["userId"],
        where: { userId: { in: ids } },
        _max: { lastSeenAt: true },
      }),
      this.prisma.lead.groupBy({
        by: ["visitorId"],
        where: { visitorId: { in: ids }, deletedAt: null },
        _count: { _all: true },
      }),
    ]);
    const ultimo = new Map(acessos.map((a) => [a.userId, a._max.lastSeenAt ?? null]));
    const contagemInteresses = new Map(interesses.map((i) => [i.visitorId, i._count._all]));

    return {
      ...rodape(total, page, pageSize),
      contagem,
      revendedores: usuarios.map((u) => ({
        ...u,
        ultimoAcesso: ultimo.get(u.id) ?? null,
        interesses: contagemInteresses.get(u.id) ?? 0,
      })),
    };
  }

  async definirAtivo(id: string, ativo: boolean): Promise<{ id: string; active: boolean }> {
    const alvo = await this.prisma.user.findFirst({
      where: { id, role: UserRole.revendedor, deletedAt: null },
      select: { id: true },
    });
    if (!alvo) {
      throw new NotFoundException({
        code: "REVENDEDOR_NOT_FOUND",
        message: "Revendedor não encontrado.",
      });
    }
    return this.prisma.$transaction(async (tx) => {
      const atualizado = await tx.user.update({
        where: { id },
        data: { active: ativo },
        select: { id: true, active: true },
      });
      if (!ativo) {
        await tx.session.updateMany({
          where: { userId: id, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }
      return atualizado;
    });
  }
}
