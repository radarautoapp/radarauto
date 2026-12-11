/**
 * JanelaSucesso
 *
 * Propósito: o "Conta criada!" do fim do cadastro no design da Flashcar (11/12/2026: era o SuccessModal
 *   do design antigo, com o ✓ e o botão de antes). Círculo amarelo com o ✓, título em itálico, uma linha
 *   e o botão vermelho.
 * Contexto: AssistenteCadastro (revendedor e lojista). Fica dentro do `.fc-tema` (fonte e cores).
 * Regras importantes: Enter também segue; não fecha no fundo (a conta já foi criada, o caminho é seguir).
 * A11y: role="dialog" com aria-modal e o título como nome; o foco vai pro botão ao abrir.
 */
"use client";

import { useEffect, useRef } from "react";

import { ConviteOk } from "../convite/ConviteOk";

export interface JanelaSucessoProps {
  aberta: boolean;
  titulo: string;
  texto?: string;
  rotulo: string;
  onSeguir: () => void;
}

export function JanelaSucesso({
  aberta,
  titulo,
  texto,
  rotulo,
  onSeguir,
}: JanelaSucessoProps): JSX.Element | null {
  const botao = useRef<HTMLButtonElement>(null);
  const seguir = useRef(onSeguir);
  seguir.current = onSeguir;

  useEffect(() => {
    if (!aberta) return;
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    botao.current?.focus();
    const tecla = (e: KeyboardEvent): void => {
      if (e.key === "Enter") seguir.current();
    };
    document.addEventListener("keydown", tecla);
    return () => {
      document.body.style.overflow = antes;
      document.removeEventListener("keydown", tecla);
    };
  }, [aberta]);

  if (!aberta) return null;
  return (
    <div className="fc-sucesso-fundo">
      <div
        className="fc-sucesso"
        role="dialog"
        aria-modal="true"
        aria-labelledby="fc-sucesso-titulo"
      >
        <ConviteOk />
        <h2 id="fc-sucesso-titulo" className="fc-sucesso-titulo">
          {titulo}
        </h2>
        {texto && <p className="fc-sucesso-texto">{texto}</p>}
        <button ref={botao} type="button" className="fc-sucesso-botao" onClick={onSeguir}>
          {rotulo}
        </button>
      </div>
    </div>
  );
}
