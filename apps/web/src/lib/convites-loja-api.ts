/**
 * lib/convites-loja-api.ts — a página do link do convite de lojista (público, sem login).
 * O cadastro em si vai pelo authApi.registerLojista com o inviteToken.
 */
import type { ConviteLojaPublico } from "@radar/types";

import { apiFetch } from "./api";

export const convitesLojaApi = {
  async ver(token: string): Promise<ConviteLojaPublico> {
    return apiFetch<ConviteLojaPublico>(`/convites-loja/${encodeURIComponent(token)}`, {
      method: "GET",
      skipAuth: true,
    });
  },
};
