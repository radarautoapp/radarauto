/**
 * FavoritarDto — corpo do POST /leads/:vehicleId/favorite (14/12/2026).
 *
 * value: true salva o carro nos Favoritos do comprador; false tira.
 */
import { IsBoolean } from "class-validator";

export class FavoritarDto {
  @IsBoolean()
  value!: boolean;
}
