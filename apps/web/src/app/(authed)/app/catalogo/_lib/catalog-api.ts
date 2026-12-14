/**
 * catalog-api.ts — cliente do catálogo público.
 *
 * Monta a query string a partir dos filtros/sort/paginação e chama
 * GET /catalog. detail() busca um veículo por id (GET /catalog/:id). Favoritos (14/12/2026):
 * favoritar() salva/tira (POST /leads/:id/favorite) e favoritos() lista (GET /catalog/favoritos).
 * Usa apiFetch (JSON autenticado).
 */
import type {
  CatalogQuery,
  CatalogResponse,
  FavoritarResponse,
  FavoritosResponse,
  LojaPublicaResponse,
  VehicleDetailResponse,
} from "@radar/types";

import { apiFetch } from "@/lib/api";

function buildQueryString(query: CatalogQuery): string {
  const p = new URLSearchParams();
  const add = (key: string, value: unknown) => {
    if (value === undefined || value === null || value === "") return;
    p.set(key, String(value));
  };

  add("q", query.q);
  add("loja", query.loja);
  add("brand", query.brand);
  add("category", query.category);
  add("city", query.city);
  add("state", query.state);
  add("fuel", query.fuel);
  add("color", query.color);
  add("priceMin", query.priceMin);
  add("priceMax", query.priceMax);
  add("yearMin", query.yearMin);
  add("yearMax", query.yearMax);
  add("kmMax", query.kmMax);
  if (query.delivery) p.set("delivery", "true");
  if (query.opportunitiesOnly) p.set("opportunitiesOnly", "true");
  if (query.optionals && query.optionals.length > 0) {
    p.set("optionals", query.optionals.join(","));
  }
  add("sort", query.sort);
  add("page", query.page);
  add("pageSize", query.pageSize);

  const s = p.toString();
  return s ? `?${s}` : "";
}

export const catalogApi = {
  list(query: CatalogQuery = {}): Promise<CatalogResponse> {
    return apiFetch<CatalogResponse>(`/catalog${buildQueryString(query)}`, {
      method: "GET",
    });
  },

  /** A loja como o comprador vê (página Carros da loja). Os carros: list({ loja: id }). */
  loja(id: string): Promise<LojaPublicaResponse> {
    return apiFetch<LojaPublicaResponse>(`/catalog/lojas/${encodeURIComponent(id)}`, {
      method: "GET",
    });
  },
  detail(id: string): Promise<VehicleDetailResponse> {
    return apiFetch<VehicleDetailResponse>(`/catalog/${id}`, { method: "GET" });
  },
  /** Salva (true) ou tira (false) o carro dos Favoritos do comprador. */
  favoritar(id: string, valor: boolean): Promise<FavoritarResponse> {
    return apiFetch<FavoritarResponse>(`/leads/${encodeURIComponent(id)}/favorite`, {
      method: "POST",
      body: { value: valor },
    });
  },
  /** Os carros salvos que ainda estão no ar (o salvo por último primeiro). */
  favoritos(): Promise<FavoritosResponse> {
    return apiFetch<FavoritosResponse>("/catalog/favoritos", { method: "GET" });
  },
};
