/**
 * IconeDuo
 *
 * Propósito: ícone de duas cores da Flashcar (base clara + detalhe escuro), no tom do lugar onde está.
 * Contexto: menu do painel, barra de baixo do celular, tela do Radar e cards de carro.
 * Regras importantes: o tom segue a iconografia do design system — fundo claro = "claro",
 *   fundo preto = "preto", fundo vermelho = "vermelho", item ativo no amarelo = "amarelo",
 *   inativo = "cinza", favorito marcado = "fav", situação boa (anúncio no ar) = "verde", seta/fechar
 *   em botão branco = "tinta" (detalhe preto, 11/12/2026).
 *   Nunca branco sobre amarelo.
 * A11y: sempre decorativo (aria-hidden); o texto ao lado ou o aria-label do botão diz o que é.
 */
"use client";

import { useId } from "react";

import { DESENHOS, type NomeIcone } from "./icones-desenhos";

export type { NomeIcone };
export type TomIcone =
  | "claro"
  | "preto"
  | "vermelho"
  | "cinza"
  | "amarelo"
  | "fav"
  | "verde"
  | "tinta";

const TONS: Record<TomIcone, [string, string]> = {
  claro: ["#F3A9A6", "#B32424"],
  preto: ["#DC3B3B", "#FCE61E"],
  vermelho: ["#FCE61E", "#121212"],
  cinza: ["#E3E0DA", "#6B6B6B"],
  amarelo: ["#DC3B3B", "#121212"],
  fav: ["#DC3B3B", "#FFFFFF"],
  verde: ["#CFE8C0", "#3D7A21"],
  tinta: ["#E3E0DA", "#121212"],
};

export interface IconeDuoProps {
  nome: NomeIcone;
  tamanho?: number;
  tom?: TomIcone;
  className?: string;
}

export function IconeDuo({
  nome,
  tamanho = 24,
  tom = "claro",
  className,
}: IconeDuoProps): JSX.Element {
  const id = `ic${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const [base, detalhe] = TONS[tom];
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {DESENHOS[nome](base, detalhe, id)}
    </svg>
  );
}
