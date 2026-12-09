/**
 * Quem compra na Flashcar (regra do Matheus, 09/12/2026): "o lojista não compra, ele apenas vende".
 *
 * Propósito: um lugar só pra regra de quem pode usar o lado de compra (o Radar, a página do carro
 *   de outra loja e os sinais de interesse que viram lead).
 * Regras importantes:
 *  - Compra: o revendedor. O admin também abre o Radar (pra conferir a vitrine), mas não gera lead.
 *  - Loja não compra: lojista e funcionário (o funcionário segue a loja) recebem STORE_DOES_NOT_BUY.
 * Usado em: CatalogService (lista e página do carro) e LeadsService.track (eventos do comprador).
 */
import { ForbiddenException } from "@nestjs/common";
import { UserRole } from "@prisma/client";

export const PAPEIS_QUE_COMPRAM: readonly UserRole[] = [UserRole.revendedor, UserRole.admin];

export function podeComprar(role: UserRole): boolean {
  return PAPEIS_QUE_COMPRAM.includes(role);
}

export function garantirQueCompra(user: { role: UserRole }): void {
  if (!podeComprar(user.role)) {
    throw new ForbiddenException({
      code: "STORE_DOES_NOT_BUY",
      message: "Loja só vende na Flashcar: o Radar é dos revendedores.",
    });
  }
}
