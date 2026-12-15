/**
 * base — a pasta onde o site mora dentro do domínio (15/12/2026: flashcar.store/vendas).
 *
 * Por quê: o Next põe a pasta sozinho nos Link, no router e nas imagens, mas não no que é montado na mão
 *   (window.location, fetch de rota do próprio site, link do anúncio). Esses usam comBase/semBase.
 * Regras importantes: o valor vem do basePath do next.config.mjs (NEXT_PUBLIC_BASE); não repetir "/vendas".
 */
export const BASE = process.env.NEXT_PUBLIC_BASE ?? "";

/** "/app" → "/vendas/app": pra window.location e fetch. */
export function comBase(caminho: string): string {
  return `${BASE}${caminho}`;
}

/** "/vendas/app/conta" → "/app/conta": pra comparar ou guardar um caminho do site. */
export function semBase(caminho: string): string {
  if (!BASE) return caminho;
  if (caminho === BASE) return "/";
  return caminho.startsWith(`${BASE}/`) ? caminho.slice(BASE.length) : caminho;
}
