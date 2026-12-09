/**
 * LojistasAdminQueryDto — ?page, ?pageSize, ?q (loja, CNPJ, dono ou e-mail) e ?filtro da aba Lojistas.
 */
import { IsIn, IsOptional } from "class-validator";

import { ListaAdminQueryDto } from "../../../common/paginacao";

export const FILTROS_LOJISTAS = ["todos", "ativos", "inativos"] as const;
export type FiltroLojistas = (typeof FILTROS_LOJISTAS)[number];

export class LojistasAdminQueryDto extends ListaAdminQueryDto {
  @IsOptional()
  @IsIn(FILTROS_LOJISTAS)
  filtro?: FiltroLojistas;
}
