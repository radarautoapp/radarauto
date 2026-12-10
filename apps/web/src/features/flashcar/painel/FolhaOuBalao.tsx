/**
 * FolhaOuBalao
 *
 * Propósito: os menus do painel abrem como balão no computador e como folha que sobe de baixo
 *   (bottom sheet) no celular (até 900 px) — pedido de 09/12/2026. Usado no "⋯" do carro do lojista,
 *   na ordem do Radar, no menu da conta, no "Mais" da barra de baixo e no sino de avisos.
 *   Com noComputador="janela", no computador abre uma janela no meio da tela (modal) em vez do
 *   balão: é o "⋯" do carro, cujo balão saía da tela embaixo (pedido de 09/12/2026).
 * Contexto: fica dentro do `.pn-pop-raiz` de cada menu; quem abre e fecha continua sendo o menu
 *   (usePopAberto). Os itens são os mesmos nos três jeitos.
 * Regras importantes: folha e janela vão por portal pro `.fc-painel` (ficam por cima de tudo e fora
 *   de card com animação/transform), travam o rolar da página enquanto estão abertas e fecham no
 *   fundo escuro, no Esc, no X (janela) e quando o item escolhido chama onFechar. Cliques dentro
 *   delas não contam como "fora" (usePopAberto ignora o que tem `data-folha`).
 * A11y: folha e janela são role="dialog" com aria-modal e título; o foco vai pro primeiro item ao
 *   abrir, o Tab fica dentro delas e o foco volta pro botão do menu ao fechar.
 */
"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";

const CELULAR = "(max-width: 900px)";
// campo de formulário entra (a janela de publicar abre já no preço de venda — 10/12/2026)
const FOCAVEL =
  "input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], button:not([disabled])";
const ITEM = [
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "a[href]",
  "button:not([disabled])",
]
  .map((s) => `.pn-folha-corpo ${s}`)
  .join(", ");

/** true no celular (até 900 px), que é quando o painel troca o menu de ícones pela barra de baixo. */
export function useEhCelular(): boolean {
  const [celular, setCelular] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(CELULAR);
    const atualizar = (): void => setCelular(mq.matches);
    atualizar();
    mq.addEventListener("change", atualizar);
    return () => mq.removeEventListener("change", atualizar);
  }, []);
  return celular;
}

export interface FolhaOuBalaoProps {
  aberto: boolean;
  onFechar: () => void;
  /** Título da folha e da janela, e nome do menu pro leitor de tela. */
  titulo: string;
  /** Classes do balão no computador (ex.: "pn-pop mv-pop"). */
  classeBalao: string;
  /** "menu" (itens) ou "dialog" (só um aviso). */
  papel?: "menu" | "dialog";
  /** No computador: "balao" (padrão, preso ao botão) ou "janela" (no meio da tela, com fundo escuro). */
  noComputador?: "balao" | "janela";
  /** id do balão (quando o botão aponta pra ele com aria-controls). */
  id?: string;
  /** A raiz do menu: o foco volta pro botão dela quando a folha ou a janela fecha. */
  raiz?: RefObject<HTMLElement | null>;
  children: ReactNode;
}

export function FolhaOuBalao({
  aberto,
  onFechar,
  titulo,
  classeBalao,
  papel = "menu",
  noComputador = "balao",
  id,
  raiz,
  children,
}: FolhaOuBalaoProps): JSX.Element | null {
  const celular = useEhCelular();
  const janela = !celular && noComputador === "janela";
  const caixa = useRef<HTMLDivElement>(null);
  const sobreposta = aberto && (celular || janela);
  // o menu costuma passar uma função nova a cada render: guarda a última sem refazer o efeito
  const fechar = useRef(onFechar);
  fechar.current = onFechar;

  // Folha e janela: travam o rolar da página, focam o primeiro item, prendem o Tab dentro e
  // devolvem o foco pro botão do menu ao fechar.
  useEffect(() => {
    if (!sobreposta) return;
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focaveis = (): HTMLElement[] =>
      Array.from(caixa.current?.querySelectorAll<HTMLElement>(FOCAVEL) ?? []);
    const primeiroItem = caixa.current?.querySelector<HTMLElement>(ITEM) ?? focaveis()[0];
    primeiroItem?.focus({ preventScroll: true });
    const tecla = (e: KeyboardEvent): void => {
      if (e.key === "Escape") {
        fechar.current();
        return;
      }
      if (e.key !== "Tab") return;
      const lista = focaveis();
      const primeiro = lista[0];
      const ultimo = lista[lista.length - 1];
      if (!primeiro || !ultimo) return;
      const atual = document.activeElement;
      const dentro = !!atual && !!caixa.current?.contains(atual);
      if (e.shiftKey && (atual === primeiro || !dentro)) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && (atual === ultimo || !dentro)) {
        e.preventDefault();
        primeiro.focus();
      }
    };
    document.addEventListener("keydown", tecla);
    const botao = raiz?.current?.querySelector<HTMLElement>("button");
    return () => {
      document.body.style.overflow = antes;
      document.removeEventListener("keydown", tecla);
      botao?.focus({ preventScroll: true });
    };
  }, [sobreposta, raiz]);

  if (!aberto) return null;

  if (!celular && !janela) {
    return (
      <div id={id} className={classeBalao} role={papel} aria-label={titulo}>
        {children}
      </div>
    );
  }

  const alvo = document.querySelector(".fc-painel") ?? document.body;
  return createPortal(
    <div
      className={janela ? "pn-folha-fundo pn-janela-fundo" : "pn-folha-fundo"}
      data-folha=""
      onClick={onFechar}
    >
      <div
        ref={caixa}
        id={id}
        className={janela ? "pn-janela" : "pn-folha"}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        onClick={(e) => e.stopPropagation()}
      >
        {janela ? (
          <button type="button" className="pn-janela-fechar" aria-label="Fechar" onClick={onFechar}>
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M6 6l12 12M18 6L6 18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>
          </button>
        ) : (
          <span className="pn-folha-alca" aria-hidden="true" />
        )}
        <strong className="pn-folha-titulo">{titulo}</strong>
        <div className="pn-folha-corpo" role={papel === "menu" ? "menu" : undefined}>
          {children}
        </div>
      </div>
    </div>,
    alvo,
  );
}
