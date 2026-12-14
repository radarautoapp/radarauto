/**
 * Tipos do detalhe público de um veículo (/catalog/:id).
 *
 * Regra de ouro do paywall: o backend NÃO envia dado premium para FREE.
 * Os campos premium (vendedor, galeria completa, insights) são opcionais e
 * só vêm preenchidos quando o usuário tem plano premium. O blur no frontend
 * é apenas UX — o dado sensível nem chega ao cliente FREE.
 */

/** Dados do vendedor (loja). Só presentes para usuários premium. */
export interface VehicleSeller {
  name: string;
  initials: string;
  city: string;
  state: string;
  phone: string;
  whatsapp: string | null;
  since: number;
  rating: number;
  reviews: number;
  verified: boolean;
  logoUrl: string | null;
}

/** Insights do anúncio. Só presentes para premium. */
export interface VehicleInsights {
  views: number;
  rankingScore: number;
}

/** Um veículo similar (card horizontal na seção "Outras oportunidades"). */
export interface SimilarVehicle {
  id: string;
  brand: string;
  model: string;
  version: string;
  year: number;
  km: number;
  price: number;
  fipe: number;
  diff: number;
  city: string;
  state: string;
  coverPhoto: string | null;
  /** True se bloqueado para o plano atual (free). */
  locked: boolean;
}

/** Detalhe completo do veículo. */
export interface VehicleDetail {
  id: string;
  storeId: string;
  /** Nome público da loja anunciante (identidade; contato segue premium). */
  storeName: string;
  brand: string;
  model: string;
  version: string;
  year: number;
  yearModel: number;
  km: number;
  fuel: string;
  transm: string;
  color: string;
  colorHex: string | null;
  plate: string | null;
  category: string;
  price: number; // centavos
  fipe: number; // centavos
  diff: number; // % vs FIPE (negativo = abaixo)
  city: string;
  state: string;
  optionals: string[];
  obs: string | null;
  /** Avaliação (10/12/2026): os gastos do carro que a loja anotou no cadastro. null = sem gastos. */
  expensesNote: string | null;
  /** Ficha (12/12/2026): único dono. */
  singleOwner: boolean;
  /** Ficha (12/12/2026): "Revisado na concessionária até", em km (null = não informado). */
  dealerServiceKm: number | null;
  delivery: boolean;
  status: string;

  /** Galeria visível. Para FREE vem limitada (primeiras N fotos). */
  photos: string[];
  /** Total real de fotos do anúncio (para mostrar "+X bloqueadas"). */
  photoCount: number;

  /** True se o usuário tem acesso premium a este recurso. */
  premium: boolean;
  /** Limite de fotos no plano free (para o lock da galeria). */
  freePhotoLimit: number;

  /** Só preenchido quando premium. */
  seller: VehicleSeller | null;
  /** Só preenchido quando premium. */
  insights: VehicleInsights | null;

  similar: SimilarVehicle[];
  /** Freteiros da loja (nome + WhatsApp), abertos na "Entrega disponível" (10/12/2026). */
  fretes?: { name: string; whatsapp: string }[];
  /** O dono da loja vendo o próprio anúncio "como o comprador vê" (sem lead nem visualização). */
  souDono?: boolean;
  /** O comprador salvou nos Favoritos (14/12/2026). */
  favoritado?: boolean;
}

export interface VehicleDetailResponse {
  vehicle: VehicleDetail;
}
