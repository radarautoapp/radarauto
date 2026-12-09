/**
 * [ADMIN] Revendedores — quem compra na Flashcar (só o revendedor compra).
 * Rotas: GET /users/admin/revendedores e PATCH /users/admin/revendedores/:id/active.
 */

export interface RevendedorAdmin {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  /** Inativo = não entra mais (o admin inativou; as sessões caem na hora). */
  active: boolean;
  createdAt: string;
  ultimoAcesso: string | null;
  /** Carros em que demonstrou interesse (viu, favoritou, chamou no WhatsApp). */
  interesses: number;
}

export interface RevendedoresAdminResponse {
  revendedores: RevendedorAdmin[];
  /** Rodapé da página (de 20 em 20) e contagem das pílulas (respeita a busca). */
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  contagem: { todos: number; ativos: number; inativos: number };
}

export interface DefinirAtivoResponse {
  revendedor: { id: string; active: boolean };
}
