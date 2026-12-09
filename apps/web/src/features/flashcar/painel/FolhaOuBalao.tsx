/**
 * FolhaOuBalao
 *
 * Propósito: os menus do painel abrem como balão no computador e como folha que sobe de baixo
 *   (bottom sheet) no celular (até 900 px) — pedido de 09/12/2026. Usado no "⋯" do carro do lojista,
 *   na ordem do Radar, no menu da conta, no "Mais" da barra de baixo e no sino de avisos.
 * Contexto: fica dentro do `.pn-pop-raiz` de cada menu; quem abre e fecha continua sendo o menu
 *   (usePopAberto). Os itens são os mesmos nos dois jeitos.
 * Regras importantes: a folha vai por portal pro `.fc-painel` (fica por cima de tudo e fora de card
 *   com animação/transform), trava o rolar da página enquanto está aberta e fecha no fundo escuro,
 *   no Esc e quando o item escolhido chama onFechar. Cliques dentro dela não contam como "fora"
 *   (usePopAberto ignora o que tem `data-folha`).
 * A11y: a folha é role="dialog" com aria-modal e título; o foco vai pro primeiro item ao abrir e
 *   volta pro botão do menu ao fechar.
 */
"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";

const CELULAR = "(max-width: 900px)";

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
  /** Título da folha (no celular) e nome do menu pro leitor de tela. */
  titulo: string;
  /** Classes do balão no computador (ex.: "pn-pop mv-pop"). */
  classeBalao: string;
  /** "menu" (itens) ou "dialog" (só um aviso). */
  papel?: "menu" | "dialog";
  /** id do balão (quando o botão aponta pra ele com aria-controls). */
  id?: string;
  /** A raiz do menu: o foco volta pro botão dela quando a folha fecha. */
  raiz?: RefObject<HTMLElement | null>;
  children: ReactNode;
}

export function FolhaOuBalao({
  aberto,
  onFechar,
  titulo,
  classeBalao,
  papel = "menu",
  id,
  raiz,
  children,
}: FolhaOuBalaoProps): JSX.Element | null {
  const celular = useEhCelular();
  const folha = useRef<HTMLDivElement>(null);
  const folhaAberta = aberto && celular;
  // o menu costuma passar uma função nova a cada render: guarda a última sem refazer o efeito
  const fechar = useRef(onFechar);
  fechar.current = onFechar;

  // Celular: trava o rolar da página, foca o primeiro item e devolve o foco pro botão ao fechar.
  useEffect(() => {
    if (!folhaAberta) return;
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const primeiro = folha.current?.querySelector<HTMLElement>("a, button");
    primeiro?.focus({ preventScroll: true });
    const esc = (e: KeyboardEvent): void => {
      if (e.key === "Escape") fechar.current();
    };
    document.addEventListener("keydown", esc);
    const botao = raiz?.current?.querySelector<HTMLElement>("button");
    return () => {
      document.body.style.overflow = antes;
      document.removeEventListener("keydown", esc);
      botao?.focus({ preventScroll: true });
    };
  }, [folhaAberta, raiz]);

  if (!aberto) return null;

  if (!celular) {
    return (
      <div id={id} className={classeBalao} role={papel} aria-label={titulo}>
        {children}
      </div>
    );
  }

  const alvo = document.querySelector(".fc-painel") ?? document.body;
  return createPortal(
    <div className="pn-folha-fundo" data-folha="" onClick={onFechar}>
      <div
        ref={folha}
        id={id}
        className="pn-folha"
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        onClick={(e) => e.stopPropagation()}
      >
        <span className="pn-folha-alca" aria-hidden="true" />
        <strong className="pn-folha-titulo">{titulo}</strong>
        <div className="pn-folha-corpo" role={papel === "menu" ? "menu" : undefined}>
          {children}
        </div>
      </div>
    </div>,
    alvo,
  );
}
