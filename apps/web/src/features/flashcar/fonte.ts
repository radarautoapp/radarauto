/**
 * fonte
 *
 * Propósito: Open Sans, a fonte do manual da Flashcar (títulos em ExtraBold itálico).
 * Contexto: aplicada na raiz da landing, do login e do cadastro; o CSS lê a variável --fc-fonte.
 * Performance: carregada pelo next/font (arquivo servido pelo próprio site, sem pedir ao Google no navegador).
 * Montagem: a fonte é baixada do Google na hora do build. Em 10/12/2026 a Vercel caiu aqui uma vez
 *   ("An error occurred in `next/font`… Cannot read properties of null (reading '1')": o Google mandou
 *   a fonte num formato que o next/font não reconhece) e daqui o mesmo pedido voltava normal; montar de
 *   novo resolveu. Se voltar a acontecer sempre, trocar por next/font/local com os .woff2 no repositório.
 */
import { Open_Sans } from "next/font/google";

export const openSans = Open_Sans({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--fc-fonte-carregada",
});
