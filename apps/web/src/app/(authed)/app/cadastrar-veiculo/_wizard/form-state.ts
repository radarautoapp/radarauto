/**
 * Tipos do formulário de veículo + autosave em localStorage.
 *
 * Draft versionado: a ordem dos steps mudou (marca → ano → modelo), então
 * rascunhos do formato antigo são descartados no load (DRAFT_VERSION).
 */

export interface VehicleFormState {
  // Step 0-3: FIPE (ordem: marca → ano → modelo → versão)
  brandCode: string;
  brandName: string;
  brandLogoUrl: string | null;
  /** Ano usado pra filtrar os modelos na FIPE (32000 = 0 km; 0 = não escolhido). */
  fipeYearFilter?: number;
  modelCode: string;
  modelName: string;
  yearCode: string;
  yearName: string;
  year: number; // fabricação
  yearModel: number;
  // Step 4
  category: string;
  // Step 5: especificações
  fuel: string;
  transm: string;
  color: string;
  colorHex: string;
  km: number | "";
  plate: string;
  // Step 6: localização
  state: string;
  city: string;
  // Step 7: preço (em centavos)
  fipeCents: number;
  priceReais: number | ""; // preço de venda (reais): o que o comprador vê — só o dono da loja digita
  clientPriceReais: number | ""; // preço do cliente (reais): o que o dono do carro pede (10/12/2026)
  // Step 8
  optionals: string[];
  delivery: boolean;
  /** Ficha (12/12/2026): único dono (botão, como Manual/Automático). */
  singleOwner: boolean;
  /** Ficha (12/12/2026): "Revisado na concessionária até", em km (vazio = não informado). */
  dealerServiceKm: number | "";
  // Step 9
  photos: string[]; // URLs (4.1c implementa upload)
  obs: string;
  /** Avaliação (10/12/2026): os gastos do carro, texto livre que aparece na página do carro. */
  expensesNote: string;
}

export const BLANK_VEHICLE_FORM: VehicleFormState = {
  brandCode: "",
  brandName: "",
  brandLogoUrl: null,
  fipeYearFilter: 0,
  modelCode: "",
  modelName: "",
  yearCode: "",
  yearName: "",
  year: 0,
  yearModel: 0,
  category: "",
  fuel: "",
  transm: "Manual",
  color: "",
  colorHex: "",
  km: "",
  plate: "",
  state: "",
  city: "",
  fipeCents: 0,
  priceReais: "",
  clientPriceReais: "",
  optionals: [],
  delivery: true,
  singleOwner: false,
  dealerServiceKm: "",
  photos: [],
  obs: "",
  expensesNote: "",
};

/**
 * O rascunho é de quem está cadastrando, na loja aberta (`dono` = pessoa + unidade; 15/12/2026). Era um só por aparelho:
 * no computador da loja, um negociador continuava o carro do outro.
 */
const PREFIXO = "radar:vehicle-draft";
const chave = (dono: string): string => `${PREFIXO}:${dono}`;

/** v1: form salvo direto (ordem antiga dos steps). v2: envelope { v, form }. */
const DRAFT_VERSION = 2;

interface DraftEnvelope {
  v: number;
  form: Partial<VehicleFormState>;
}

export function loadDraft(dono: string): VehicleFormState | null {
  if (typeof window === "undefined") return null;
  try {
    // o rascunho antigo, sem dono, não dá pra saber de quem é
    window.localStorage.removeItem(PREFIXO);
    const raw = window.localStorage.getItem(chave(dono));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DraftEnvelope;
    if (parsed?.v !== DRAFT_VERSION) {
      window.localStorage.removeItem(chave(dono));
      return null;
    }
    const form = { ...BLANK_VEHICLE_FORM, ...parsed.form };
    // só aberto e fechado, sem escolher nem a marca: não é rascunho
    return form.brandCode ? form : null;
  } catch {
    return null;
  }
}

export function saveDraft(dono: string, form: VehicleFormState): void {
  if (typeof window === "undefined") return;
  try {
    const envelope: DraftEnvelope = { v: DRAFT_VERSION, form };
    window.localStorage.setItem(chave(dono), JSON.stringify(envelope));
  } catch {
    // ignora (quota, modo privado, etc.)
  }
}

export function clearDraft(dono: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(chave(dono));
  } catch {
    // ignora
  }
}
