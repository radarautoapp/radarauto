/**
 * Formatos da tela de Visualizações (/app/interessados): temperatura, tempo, "visto há…", iniciais e reais.
 * Contexto: CartaoInteressado e a página. A temperatura vem pronta do backend (lead.score,
 *   calculada em apps/api/src/modules/leads/lead-score.ts); aqui só vira nome e cor.
 */

export type Temp = "hot" | "warm" | "cold";

export const tempOf = (score: string): Temp =>
  score === "HOT" ? "hot" : score === "WARM" ? "warm" : "cold";

/** Singular (pílula) e plural (coluna/aba). */
export const TEMP_ROTULO: Record<Temp, { um: string; varios: string }> = {
  hot: { um: "Quente", varios: "Quentes" },
  warm: { um: "Morno", varios: "Mornos" },
  cold: { um: "Frio", varios: "Frios" },
};

export const TEMPS: Temp[] = ["hot", "warm", "cold"];

export function tempoNaTela(segundos: number): string {
  if (segundos < 60) return `${segundos}s`;
  const min = Math.floor(segundos / 60);
  const resto = segundos % 60;
  return resto > 0 ? `${min}m${resto}s` : `${min}min`;
}

export function vistoHa(iso: string): string {
  const horas = (Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60);
  if (horas < 1) return "há pouco";
  if (horas < 24) return `há ${Math.floor(horas)}h`;
  const dias = Math.floor(horas / 24);
  return dias === 1 ? "ontem" : `há ${dias} dias`;
}

export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  const duas =
    partes.length > 1 ? `${partes[0]![0]}${partes[partes.length - 1]![0]}` : nome.slice(0, 2);
  return duas.toUpperCase();
}

export const brl = (centavos: number): string =>
  (centavos / 100).toLocaleString("pt-BR", { maximumFractionDigits: 0 });
