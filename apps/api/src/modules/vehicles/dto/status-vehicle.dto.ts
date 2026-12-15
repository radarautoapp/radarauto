/**
 * StatusVehicleDto — pausar, reativar, marcar vendido ou desfazer. Ação que não existe volta 400 (dava 500).
 */
import { IsIn } from "class-validator";

export const ACOES_DO_ANUNCIO = ["pause", "activate", "sell", "unsell"] as const;
export type AcaoDoAnuncio = (typeof ACOES_DO_ANUNCIO)[number];

export class StatusVehicleDto {
  @IsIn(ACOES_DO_ANUNCIO)
  action!: AcaoDoAnuncio;
}
