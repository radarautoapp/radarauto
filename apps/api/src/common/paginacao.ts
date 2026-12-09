/**
 * Paginação das listas do admin (Carros, Lojistas, Revendedores).
 *
 * Propósito: um jeito só de ler `page`/`pageSize` da URL e montar o rodapé da página.
 * Regras importantes: 20 por página por padrão, no máximo 50; a página começa em 1; página além do
 *   fim volta vazia (o site mostra o rodapé com o total e a pessoa volta). A busca (`q`) tem no
 *   máximo 80 letras. O filtro de cada lista é validado no DTO dela (IsIn).
 */
import { Type } from "class-transformer";
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from "class-validator";

export const POR_PAGINA = 20;
export const POR_PAGINA_MAX = 50;

/** Query comum: ?page=2&pageSize=20&q=texto (cada lista soma o seu ?filtro=). */
export class ListaAdminQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(POR_PAGINA_MAX)
  pageSize?: number;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  q?: string;
}

/** O rodapé que toda lista devolve junto com os itens. */
export interface PaginaInfo {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export function paginar(query: { page?: number; pageSize?: number }): {
  page: number;
  pageSize: number;
  skip: number;
  take: number;
} {
  const page = query.page && query.page > 0 ? Math.floor(query.page) : 1;
  const pedido = query.pageSize && query.pageSize > 0 ? Math.floor(query.pageSize) : POR_PAGINA;
  const pageSize = Math.min(pedido, POR_PAGINA_MAX);
  return { page, pageSize, skip: (page - 1) * pageSize, take: pageSize };
}

export function rodape(total: number, page: number, pageSize: number): PaginaInfo {
  return { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

/** Texto da busca limpo (sem espaços nas pontas); vazio = sem busca. */
export function textoDaBusca(q?: string): string | null {
  const limpo = (q ?? "").trim();
  return limpo.length > 0 ? limpo : null;
}
