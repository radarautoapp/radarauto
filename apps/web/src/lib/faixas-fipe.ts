/**
 * Faixas do preço contra a FIPE — as regras do Radar num lugar só pro front.
 *
 * Propósito: o cadastro de veículo (velocímetro do preço) e o card do Radar usam os mesmos números.
 * Regra importante: o backend aplica estes MESMOS números em
 *   apps/api/src/modules/catalog/catalog.service.ts (OPP_STRIP_DIFF = -15, OPPORTUNITY_DIFF = -20).
 *   Mudou aqui, muda lá (e vice-versa). Fica na web porque o @radar/types só serve tipos (o
 *   index dele importa com ".js" e o Next não resolve isso pra valor em tempo de execução).
 */

export const FAIXAS_FIPE = {
  /** Até aqui (inclusive) o carro fica "bem abaixo da FIPE" e entra no radar do topo do Radar. */
  bemAbaixo: -15,
  /** Até aqui (inclusive) é Oportunidade: filtro Oportunidades + a economia no card. */
  oportunidade: -20,
} as const;

/** Diferença % do preço pra FIPE, arredondada como o Radar faz (Math.round). Sem FIPE = 0. */
export function diffFipe(precoCents: number, fipeCents: number): number {
  if (!fipeCents || fipeCents <= 0) return 0;
  return Math.round(((precoCents - fipeCents) / fipeCents) * 100);
}

/**
 * Maior preço (de R$ 100 em R$ 100, em centavos) que ainda dá `alvo`% ou menos na conta do Radar.
 * Ex.: FIPE R$ 79.900 e alvo -15 → R$ 68.300.
 */
export function precoAteFaixa(fipeCents: number, alvo: number): number {
  if (!fipeCents || fipeCents <= 0) return 0;
  // Math.round(x) <= alvo  ⇔  x < alvo + 0,5
  const limite = (fipeCents * (100 + alvo + 0.5)) / 100;
  let preco = (Math.ceil(limite / 10000) - 1) * 10000;
  while (preco > 0 && diffFipe(preco, fipeCents) > alvo) preco -= 10000;
  return Math.max(preco, 0);
}
