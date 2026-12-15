/**
 * destinoSeguro
 *
 * Propósito: decide pra onde a pessoa vai depois de entrar (login) ou de criar a conta (cadastro),
 *   a partir do ?next= da URL — assim quem abriu um link (ex.: o carro que mandaram no WhatsApp)
 *   volta pra ele em vez de cair no início.
 * Contexto: usado no /login, no /cadastro, no guarda das rotas logadas (useAuthGuard) e no /v/[id].
 * Regras importantes: só aceita caminho interno do painel ("/app" ou "/app/…") e, desde 11/12/2026, as
 *   páginas de convite ("/convite/…" e "/convite-loja/…": quem já tem conta entra e volta pra aceitar).
 *   Qualquer outra coisa (endereço de outro site, "//", "\") vira "/app" — evita mandar a pessoa pra fora
 *   (redirecionamento aberto). Confere o endereço JÁ RESOLVIDO: o navegador junta os "..", e "/app/../../x"
 *   sairia da pasta do sistema pro WordPress do flashcar.store (15/12/2026).
 */
export const DESTINO_PADRAO = "/app";

/** Endereço de mentira, só pra resolver o caminho do jeito que o navegador resolve. */
const INTERNO = "https://interno.invalid";

export function destinoSeguro(next: string | null | undefined): string {
  if (!next) return DESTINO_PADRAO;
  let u: URL;
  try {
    u = new URL(next, INTERNO);
  } catch {
    return DESTINO_PADRAO;
  }
  const doPainel = u.pathname === "/app" || u.pathname.startsWith("/app/");
  const convite = /^\/convite(-loja)?\/[A-Za-z0-9_-]+$/.test(u.pathname);
  if (u.origin !== INTERNO || u.pathname.includes("//") || (!doPainel && !convite))
    return DESTINO_PADRAO;
  return u.pathname + u.search;
}

/** Endereço do login ou do cadastro que, no fim, volta pro destino. */
export function comVolta(base: "/login" | "/cadastro" | "/esqueci-senha", destino: string): string {
  const seguro = destinoSeguro(destino);
  return seguro === DESTINO_PADRAO ? base : `${base}?next=${encodeURIComponent(seguro)}`;
}
