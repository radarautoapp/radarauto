/**
 * CarrosAdminQueryDto — ?page, ?pageSize, ?q (marca, modelo, versão, placa ou loja) e ?filtro da aba Carros.
 */
import { IsIn, IsOptional } from "class-validator";

import { ListaAdminQueryDto } from "../../../common/paginacao";

export const FILTROS_CARROS = ["todos", "ativos", "aguardando", "pausados", "vendidos"] as const;
export type FiltroCarros = (typeof FILTROS_CARROS)[number];

export class CarrosAdminQueryDto extends ListaAdminQueryDto {
  @IsOptional()
  @IsIn(FILTROS_CARROS)
  filtro?: FiltroCarros;
}
