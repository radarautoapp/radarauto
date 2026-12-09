/**
 * Listas do admin (Carros, Lojistas, Revendedores): de 20 em 20, com busca e filtro.
 * Query: ?page=1&pageSize=20&q=texto&filtro=... — cada resposta traz o rodapé (PaginaInfo) e a
 * contagem das pílulas (que respeita a busca).
 */

export interface PaginaInfo {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ListaAdminQuery {
  page?: number;
  pageSize?: number;
  q?: string;
  filtro?: string;
}

/** [ADMIN] Carro da aba Carros (GET /admin/carros). */
export interface CarroAdmin {
  id: string;
  brand: string;
  model: string;
  version: string;
  year: number;
  yearModel: number;
  km: number;
  /** Centavos. */
  price: number;
  /** Centavos. */
  fipe: number;
  city: string;
  state: string;
  foto: string | null;
  createdAt: string;
  status: "DRAFT" | "PENDING" | "ACTIVE" | "INACTIVE" | "EXPIRED" | "SOLD" | "BLOCKED" | null;
  views: number;
  interessados: number;
  /** ativa = loja Ativa em Lojistas; inativa = o carro não aparece pros revendedores. */
  loja: { id: string; name: string; ativa: boolean };
}

export interface CarrosAdminResponse extends PaginaInfo {
  carros: CarroAdmin[];
  contagem: {
    todos: number;
    ativos: number;
    aguardando: number;
    pausados: number;
    vendidos: number;
  };
}
