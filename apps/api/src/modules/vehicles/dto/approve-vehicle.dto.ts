/**
 * ApproveVehicleDto — publicar o carro que o funcionário cadastrou (PENDING → ACTIVE).
 *
 * Propósito: o dono da loja define aqui o preço de venda, o que o comprador vê (09/12/2026). O preço que
 *   veio do cadastro é o do cliente (o que o dono do carro pede) e nunca vai pra vitrine.
 */
import { Type } from "class-transformer";
import { IsInt, Max, Min } from "class-validator";

import { PRECO_MAXIMO } from "./preco-maximo";

export class ApproveVehicleDto {
  /** Preço de venda em CENTAVOS. */
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(PRECO_MAXIMO, { message: "Confira o preço de venda." })
  price!: number;
}
