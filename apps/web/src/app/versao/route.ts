/**
 * GET /versao — a versão (commit) que está no ar agora.
 *
 * Propósito: o site aberto no celular compara com a versão dele e se atualiza sozinho depois de uma
 *   publicação (lib/useVersaoNova.ts). Nada sensível: só o código do commit.
 */
export const dynamic = "force-dynamic";

export function GET(): Response {
  return Response.json(
    { versao: process.env.NEXT_PUBLIC_VERSAO ?? "local" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
