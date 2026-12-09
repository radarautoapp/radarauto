/**
 * paywall.ts — a chave da cobrança (Premium) da Flashcar.
 *
 * Decisão do Matheus em 09/12/2026: por enquanto ninguém paga, tudo liberado pra todo mundo.
 * Com a chave desligada, o catálogo (ordem, páginas, carros trancados), a página do carro (todas
 * as fotos, o contato da loja, os números e os parecidos) e as Visualizações (Engine de Leads)
 * tratam qualquer usuário como Premium.
 *
 * Pra voltar a cobrar: PAYWALL.ligado = true — o resto (FREE_CATALOG_LIMIT, FREE_PHOTO_LIMIT,
 * PREMIUM_REQUIRED) volta a valer como antes, sem outra mudança. Os testes do catálogo e dos leads
 * ligam a chave pra continuar blindando a trava.
 */

export const PAYWALL = {
  /** false = liberado pra todos (decisão de 09/12/2026). */
  ligado: false,
};

/** A cobrança está valendo? */
export function paywallLigado(): boolean {
  return PAYWALL.ligado;
}

/** O usuário (ou a loja, pelo plano do dono) vê tudo? Premium, ou a cobrança desligada. */
export function temAcessoCompleto(plan: string | null | undefined): boolean {
  return !PAYWALL.ligado || plan === "premium";
}
