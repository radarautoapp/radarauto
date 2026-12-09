/**
 * lib/revendedores-api.ts — [ADMIN] a aba Revendedores (lista e ativar/inativar).
 */
import type {
  DefinirAtivoResponse,
  ListaAdminQuery,
  RevendedoresAdminResponse,
} from "@radar/types";

import { queryDaLista } from "./admin-listas";
import { apiFetch } from "./api";

export const revendedoresApi = {
  async listar(params: ListaAdminQuery = {}): Promise<RevendedoresAdminResponse> {
    return apiFetch<RevendedoresAdminResponse>(`/users/admin/revendedores${queryDaLista(params)}`, {
      method: "GET",
    });
  },

  async definirAtivo(id: string, active: boolean): Promise<DefinirAtivoResponse> {
    return apiFetch<DefinirAtivoResponse>(`/users/admin/revendedores/${id}/active`, {
      method: "PATCH",
      body: { active },
    });
  },
};
