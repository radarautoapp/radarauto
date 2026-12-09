/**
 * RevendedoresAdminQueryDto — ?page, ?pageSize, ?q (nome ou e-mail) e ?filtro da aba Revendedores.
 */
import { IsIn, IsOptional } from "class-validator";

import { ListaAdminQueryDto } from "../../../common/paginacao";

export const FILTROS_REVENDEDORES = ["todos", "ativos", "inativos"] as const;
export type FiltroRevendedores = (typeof FILTROS_REVENDEDORES)[number];

export class RevendedoresAdminQueryDto extends ListaAdminQueryDto {
  @IsOptional()
  @IsIn(FILTROS_REVENDEDORES)
  filtro?: FiltroRevendedores;
}
