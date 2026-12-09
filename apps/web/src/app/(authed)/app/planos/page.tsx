/**
 * /app/planos — fora do ar enquanto a cobrança estiver desligada.
 *
 * Propósito: a cobrança (Premium) está desligada desde 09/12/2026 (`PAYWALL.ligado = false` em
 *   apps/api/src/common/paywall.ts): ninguém paga e todo mundo tem acesso completo. A tela de planos era só vitrine
 *   (Pix de exemplo, cartão de mentira, "via Stripe" sem Stripe), então quem abrir este endereço volta pro painel.
 * Contexto: a tela completa continua em ./PlanosComCobranca.tsx, sem rota. Os botões que levavam pra cá só aparecem
 *   quando o backend tranca algo (PREMIUM_REQUIRED, card trancado), o que não acontece com a cobrança desligada.
 * Pra religar: trocar o redirect por `export { default } from "./PlanosComCobranca";`, voltar "plans" nos menus
 *   (lib/nav-config.ts) e ligar a cobrança de verdade no backend.
 */
import { redirect } from "next/navigation";

export default function PlanosPage(): never {
  redirect("/app");
}
