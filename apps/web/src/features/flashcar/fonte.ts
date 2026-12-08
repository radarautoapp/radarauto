/**
 * fonte
 *
 * Propósito: Open Sans, a fonte do manual da Flashcar (títulos em ExtraBold itálico).
 * Contexto: aplicada na raiz da landing, do login e do cadastro; o CSS lê a variável --fc-fonte.
 * Performance: carregada pelo next/font (arquivo servido pelo próprio site, sem pedir ao Google no navegador).
 */
import { Open_Sans } from "next/font/google";

export const openSans = Open_Sans({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--fc-fonte-carregada",
});
