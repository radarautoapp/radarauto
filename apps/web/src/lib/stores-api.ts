/**
 * lib/stores-api.ts
 */
import type {
  AdicionarFreteRequest,
  AdminOverview,
  ConviteLojaResponse,
  ConvitesLojaResponse,
  ExcluirLojaRequest,
  GetMyStoreResponse,
  ListaDeFretesResponse,
  ListaAdminQuery,
  ListStoresForAdminResponse,
  RemoveStoreLogoResponse,
  ResumoDaLojaResponse,
  SetSellingStatusRequest,
  TrocarEmailDoDonoRequest,
  TrocarEmailDoDonoResponse,
  UpdateStoreRequest,
  UpdateStoreResponse,
  UploadStoreLogoResponse,
} from "@radar/types";

import { queryDaLista } from "./admin-listas";
import { apiFetch } from "./api";
import { comprimirFoto, FOTO_LOGO } from "./comprimir-foto";

/** A busca do resumo da loja na moldura do painel (a tela Loja invalida depois de mudar o nome ou a logo). */
export const CHAVE_DA_LOJA = ["loja", "resumo"] as const;

export const storesApi = {
  /** Freteiros da loja (10/12/2026): quem é da loja lê; só o lojista adiciona e tira. */
  async listarFretes(): Promise<ListaDeFretesResponse> {
    return apiFetch<ListaDeFretesResponse>("/stores/me/fretes");
  },

  async adicionarFrete(body: AdicionarFreteRequest): Promise<ListaDeFretesResponse> {
    return apiFetch<ListaDeFretesResponse>("/stores/me/fretes", { method: "POST", body });
  },

  async removerFrete(id: string): Promise<ListaDeFretesResponse> {
    return apiFetch<ListaDeFretesResponse>(`/stores/me/fretes/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },

  async getMine(): Promise<GetMyStoreResponse> {
    return apiFetch<GetMyStoreResponse>("/stores/me", { method: "GET" });
  },

  /** Nome, logo e situação da loja, pra moldura do painel: a equipe toda lê, inclusive o negociador. */
  async resumo(): Promise<ResumoDaLojaResponse> {
    return apiFetch<ResumoDaLojaResponse>("/stores/me/resumo");
  },

  async updateMine(body: UpdateStoreRequest): Promise<UpdateStoreResponse> {
    return apiFetch<UpdateStoreResponse>("/stores/me", {
      method: "PATCH",
      body,
    });
  },

  /** Upload de logo (multipart). */
  async uploadLogo(file: Blob, filename = "logo.jpg"): Promise<UploadStoreLogoResponse> {
    // logo menor antes de enviar (a API na Vercel aceita até 4,5 MB por envio)
    const pronta = await comprimirFoto(file, filename, FOTO_LOGO);
    const form = new FormData();
    form.append("file", pronta, pronta.name);
    return apiFetch<UploadStoreLogoResponse>("/stores/me/logo", { method: "POST", body: form });
  },

  async removeLogo(): Promise<RemoveStoreLogoResponse> {
    return apiFetch<RemoveStoreLogoResponse>("/stores/me/logo", { method: "DELETE" });
  },

  /** [ADMIN] Lista todas as lojas com o lojista dono. */
  async listAllForAdmin(params: ListaAdminQuery = {}): Promise<ListStoresForAdminResponse> {
    return apiFetch<ListStoresForAdminResponse>(`/stores/admin/all${queryDaLista(params)}`, {
      method: "GET",
    });
  },

  /** [ADMIN] Aprova ou revoga a permissao de venda de uma loja. */
  async setSellingStatus(storeId: string, approved: boolean): Promise<GetMyStoreResponse> {
    const body: SetSellingStatusRequest = { approved };
    return apiFetch<GetMyStoreResponse>(`/stores/admin/${storeId}/selling-status`, {
      method: "PATCH",
      body,
    });
  },

  /** [ADMIN] Troca o e-mail com que o dono da loja entra (as sessões dele caem; ele é avisado no novo). */
  async trocarEmailDoDono(storeId: string, email: string): Promise<TrocarEmailDoDonoResponse> {
    const body: TrocarEmailDoDonoRequest = { email };
    return apiFetch<TrocarEmailDoDonoResponse>(`/stores/admin/${storeId}/owner-email`, {
      method: "PATCH",
      body,
    });
  },

  /** [ADMIN] Exclui a loja: carros fora do ar, equipe sem acesso, CNPJ e e-mail livres. */
  async excluirLoja(storeId: string): Promise<void> {
    const body: ExcluirLojaRequest = { confirmed: true };
    await apiFetch<{ deleted: true }>(`/stores/admin/${storeId}/delete`, { method: "POST", body });
  },

  /** [ADMIN] Metricas gerais da plataforma. */
  async getOverview(): Promise<AdminOverview> {
    return apiFetch<AdminOverview>("/stores/admin/overview", { method: "GET" });
  },

  /** [ADMIN] Convites de lojista abertos (inclui os vencidos, pra reenviar). */
  async listarConvites(): Promise<ConvitesLojaResponse> {
    return apiFetch<ConvitesLojaResponse>("/stores/admin/invites", { method: "GET" });
  },

  /** [ADMIN] Manda o convite de lojista (se já tinha um aberto pro e-mail, ele é trocado). */
  async convidarLoja(email: string): Promise<ConviteLojaResponse> {
    return apiFetch<ConviteLojaResponse>("/stores/admin/invites", {
      method: "POST",
      body: { email },
    });
  },

  /** [ADMIN] Manda de novo (link novo, mais 7 dias). */
  async reenviarConvite(id: string): Promise<ConviteLojaResponse> {
    return apiFetch<ConviteLojaResponse>(`/stores/admin/invites/${id}/resend`, { method: "POST" });
  },

  /** [ADMIN] Cancela o convite. */
  async cancelarConvite(id: string): Promise<void> {
    await apiFetch<void>(`/stores/admin/invites/${id}`, { method: "DELETE" });
  },
};
