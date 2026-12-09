/**
 * lib/carros-admin-api.ts — [ADMIN] a aba Carros (GET /admin/carros, de 20 em 20).
 */
import type { CarrosAdminResponse, ListaAdminQuery } from "@radar/types";

import { queryDaLista } from "./admin-listas";
import { apiFetch } from "./api";

export const carrosAdminApi = {
  async listar(params: ListaAdminQuery = {}): Promise<CarrosAdminResponse> {
    return apiFetch<CarrosAdminResponse>(`/admin/carros${queryDaLista(params)}`, { method: "GET" });
  },
};
