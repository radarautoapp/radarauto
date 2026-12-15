/**
 * ExcluirLojaDto — a exclusão só vale com a confirmação explícita no pedido (Regra 29: ação que não tem volta na tela).
 */
import { Equals } from "class-validator";

export class ExcluirLojaDto {
  @Equals(true, { message: "Confirme a exclusão da loja." })
  confirmed!: boolean;
}
