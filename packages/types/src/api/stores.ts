/**
 * Store DTOs (frontend ↔ backend).
 */

/** Status de aprovação de venda da loja (espelha o enum StoreSellingStatus do Prisma). */
export type StoreSellingStatus = "NONE" | "PENDING" | "APPROVED";

export interface PublicStore {
  id: string;
  name: string;
  initials: string;
  cnpj: string;
  legalName: string | null;
  tradeName: string | null;
  phone: string;
  whatsapp: string | null;
  email: string | null;
  city: string;
  state: string;
  since: number;
  rating: number;
  reviews: number;
  verified: boolean;
  sellingStatus: StoreSellingStatus;
  description: string | null;
  logoUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

/** GET /stores/me/resumo — o que a moldura do painel mostra da loja (a equipe toda lê, inclusive o negociador). */
export interface ResumoDaLojaResponse {
  store: {
    id: string;
    name: string;
    logoUrl: string | null;
    city: string;
    state: string;
    sellingStatus: StoreSellingStatus;
  };
}

export interface GetMyStoreResponse {
  store: PublicStore;
}

export interface UpdateStoreRequest {
  name?: string;
  phone?: string;
  phoneVerificationToken?: string;
  whatsapp?: string;
  whatsappVerificationToken?: string;
  email?: string;
  description?: string;
}

export interface UpdateStoreResponse {
  store: PublicStore;
}

export interface UploadStoreLogoResponse {
  store: PublicStore;
}

export interface RemoveStoreLogoResponse {
  store: PublicStore;
}

export interface AdminStoreItem {
  id: string;
  name: string;
  cnpj: string;
  city: string;
  state: string;
  sellingStatus: "NONE" | "PENDING" | "APPROVED";
  createdAt: string;
  /** O e-mail com que o dono entra no sistema (não é o comercial da loja). */
  ownerEmail: string | null;
  /** De quantas unidades ele é dono: o e-mail de entrada é um só pra todas. */
  ownerStoreCount: number;
  /** Carros cadastrados e pessoas com acesso (com o dono): o que sai junto se a loja for excluída. */
  vehicleCount: number;
  peopleCount: number;
  logoUrl: string | null;
}

export interface TrocarEmailDoDonoRequest {
  email: string;
}

export interface TrocarEmailDoDonoResponse {
  email: string;
  /** false: a troca valeu, mas o aviso pro e-mail novo não saiu. */
  avisoEnviado: boolean;
}

export interface ExcluirLojaRequest {
  confirmed: true;
}

export interface ListStoresForAdminResponse {
  stores: AdminStoreItem[];
  /** Rodapé da página (de 20 em 20) e contagem das pílulas (respeita a busca). */
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  contagem: { todos: number; ativos: number; inativos: number };
}

export interface SetSellingStatusRequest {
  approved: boolean;
}

export interface AdminOverview {
  storesTotal: number;
  storesApproved: number;
  storesPending: number;
  vehiclesActive: number;
  vehiclesNew7d: number;
  buyersTotal: number;
  buyersNew7d: number;
  leadsTotal: number;
  leadsNew7d: number;
  soldTotal: number;
  soldThisMonth: number;
  avgDiscountPercent: number | null;
  growth: Array<{ date: string; stores: number; vehicles: number; leads: number }>;
  topStores: Array<{
    id: string;
    name: string;
    city: string;
    state: string;
    activeVehicles: number;
  }>;
  byState: Array<{ state: string; stores: number; vehicles: number }>;
  leadFunnel: { hot: number; warm: number; cold: number };
  mrrEstimateCents: number;
  activeSubscribers: number;
  mrrTrend: Array<{ weekStart: string; newSubscribers: number }>;
}

/** Freteiro parceiro da loja (10/12/2026): o comprador abre o WhatsApp dele na "Entrega disponível". */
export interface FreteDaLoja {
  id: string;
  name: string;
  /** Só os dígitos (DDD + número). */
  whatsapp: string;
}

export interface ListaDeFretesResponse {
  fretes: FreteDaLoja[];
}

export interface AdicionarFreteRequest {
  name: string;
  whatsapp: string;
}
