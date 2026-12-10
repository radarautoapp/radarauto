/**
 * Vehicles — tipos de listagem e gestão (meus-veículos).
 */

export type ListingStatusDto =
  | "DRAFT"
  | "PENDING"
  | "ACTIVE"
  | "INACTIVE"
  | "EXPIRED"
  | "SOLD"
  | "BLOCKED";

export interface VehicleListItem {
  id: string;
  brand: string;
  model: string;
  version: string;
  year: number;
  yearModel: number;
  km: number;
  color: string;
  /** Preço de venda (centavos): o que o comprador vê. null pro funcionário — só o dono da loja vê (09/12/2026). */
  price: number | null;
  /** Preço do cliente (centavos): o que o dono do carro pede. O comprador nunca vê. */
  clientPrice: number | null;
  fipe: number; // centavos
  city: string;
  state: string;
  coverPhoto: string | null;
  photoCount: number;
  delivery: boolean;
  /** Status do anúncio */
  status: ListingStatusDto;
  views: number;
  favorites: number;
  /** Quem criou (nome) — útil pro lojista ver quem cadastrou */
  createdByName: string;
  /** Se o veículo aguarda aprovação do lojista */
  pendingApproval: boolean;
  createdAt: string;
  /** Quando a janela de 24h do anúncio ativo expira (ISO) — null se não ativo. */
  expiresAt: string | null;
}

export interface ListVehiclesResponse {
  vehicles: VehicleListItem[];
}

/** Publicar o carro do funcionário: o dono define o preço de venda (centavos). */
export interface ApproveVehicleRequest {
  price: number;
}

export interface ApproveVehicleResponse {
  id: string;
  status: ListingStatusDto;
}

export interface SetVehicleStatusResponse {
  status: ListingStatusDto;
}

export interface RemoveVehicleResponse {
  deleted: boolean;
}
