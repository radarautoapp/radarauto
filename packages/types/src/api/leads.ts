/**
 * Tipos da API de leads (tela do lojista).
 */

export type LeadScoreLabel = "COLD" | "WARM" | "HOT";

export interface LeadItem {
  id: string;
  name: string;
  /** Telefone: vem pros quentes e mornos e pra quem tentou contato; o frio fica sem (14/12/2026). */
  phone: string | null;
  score: LeadScoreLabel;
  /** Pontuação fina 0–100 (ordenação/visual). */
  points: number;
  clicks: number;
  timeSeconds: number;
  favorited: boolean;
  whatsappClicked: boolean;
  telegramClicked: boolean;
  lastSeen: string;
}

export interface LeadVehicleGroup {
  vehicleId: string;
  brand: string;
  model: string;
  version: string;
  year: number;
  price: number;
  coverPhoto: string | null;
  /**
   * Quem cadastrou o carro (o negociador dele; pode ser o dono ou o gestor). As Visitas filtram por
   * ele (14/12/2026). null só se o anúncio não existir.
   */
  negociador: { id: string; name: string } | null;
  totalLeads: number;
  hotCount: number;
  leads: LeadItem[];
}

/** Resposta do POST /leads/:vehicleId/favorite (14/12/2026). */
export interface FavoritarResponse {
  favoritado: boolean;
}

export interface LeadsResponse {
  items: LeadVehicleGroup[];
  totalLeads: number;
  totalHot: number;
}
