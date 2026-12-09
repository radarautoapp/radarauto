/**
 * lib/admin-listas.ts — monta a query das listas do admin (?page, ?pageSize, ?q, ?filtro).
 * Campo vazio não vai na URL (a API recusa campo desconhecido, mas aceita a falta).
 */
import type { ListaAdminQuery } from "@radar/types";

export function queryDaLista(params: ListaAdminQuery = {}): string {
  const busca = new URLSearchParams();
  if (params.page && params.page > 1) busca.set("page", String(params.page));
  if (params.pageSize) busca.set("pageSize", String(params.pageSize));
  if (params.q && params.q.trim()) busca.set("q", params.q.trim());
  if (params.filtro && params.filtro !== "todos") busca.set("filtro", params.filtro);
  const s = busca.toString();
  return s ? `?${s}` : "";
}
