/**
 * Quem vê e mexe em cada carro da loja (regra do Matheus, 10/12/2026): "funcionário só pode ter acesso aos
 * carros que ele mesmo cadastrou; apenas o lojista pode ver e editar todos".
 *
 * Propósito: um lugar só pra essa regra, usada na lista de Meus veículos, na edição, em pausar/vender/excluir
 *   e na lista de interessados (Visualizações).
 * Regras importantes:
 *  - Lojista, gestor (11/12/2026) e admin: todos os carros da loja (common/papeis-da-loja.ts).
 *  - Funcionário: só os que ele cadastrou. Quem cadastrou fica no anúncio (Listing.createdById), que nasce
 *    junto com o carro (um pra um), então não precisa de coluna nova. Carro sem anúncio: só o lojista.
 *  - Carro de outra loja: ninguém (como antes).
 * Usado em: VehiclesService (list, findOneForEdit, update, setStatus, remove) e LeadsService.listForStore.
 */
import { ForbiddenException } from "@nestjs/common";
import { Prisma, UserRole } from "@prisma/client";

import { mandaComoDono } from "./papeis-da-loja";

type QuemPede = { id: string; role: UserRole; storeId?: string | null };
type Carro = { storeId: string; listing: { createdById: string } | null };

/** Dono, gestor e admin enxergam todos os carros da loja; o funcionário, só os dele. */
export function veTodosOsCarrosDaLoja(user: { role: UserRole }): boolean {
  return mandaComoDono(user.role);
}

/** Pedaço do `where` (em Vehicle) que deixa só os carros que a pessoa pode ver. Junta com o filtro da loja. */
export function filtroDosCarrosQueVe(user: QuemPede): Prisma.VehicleWhereInput {
  return veTodosOsCarrosDaLoja(user) ? {} : { listing: { createdById: user.id } };
}

/** Pode ver/editar/pausar/vender/excluir este carro? Mesma loja e, se for funcionário, cadastrado por ele. */
export function podeMexerNoCarro(user: QuemPede, carro: Carro): boolean {
  if (!user.storeId || carro.storeId !== user.storeId) return false;
  return veTodosOsCarrosDaLoja(user) || carro.listing?.createdById === user.id;
}

/** Recusa com 403 NOT_ALLOWED (a mensagem diz a ação: editar, alterar, excluir). */
export function garantirQuePodeMexer(user: QuemPede, carro: Carro, mensagem: string): void {
  if (!podeMexerNoCarro(user, carro)) {
    throw new ForbiddenException({ code: "NOT_ALLOWED", message: mensagem });
  }
}
