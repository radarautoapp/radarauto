/**
 * EditFieldModal
 *
 * Propósito: a janela de editar um dado (nome, WhatsApp, senha, dados da loja, logo).
 * Visual (11/12/2026): no design novo — a mesma janela do "⋯" do carro (FolhaOuBalao): no meio da tela
 *   no computador, folha que sobe de baixo no celular; título em itálico, o X novo; o texto de apoio
 *   (quando tem) vai no começo do corpo, em cinza. Antes era o modal do design antigo.
 * Regras importantes: fecha no fundo, no Esc e no X — menos na tela de "deu certo" (successState), que
 *   fecha sozinha. O foco vai pro primeiro campo ao abrir.
 * A11y: role="dialog" com o título como nome (FolhaOuBalao).
 */
"use client";

import type { ReactNode } from "react";

import { FolhaOuBalao } from "@/features/flashcar/painel/FolhaOuBalao";

export interface EditFieldModalSuccess {
  title: string;
  description?: string;
}

export interface EditFieldModalProps {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  successState?: EditFieldModalSuccess | null;
  children: ReactNode;
}

export function EditFieldModal({
  open,
  title,
  description,
  onClose,
  successState,
  children,
}: EditFieldModalProps): JSX.Element | null {
  const inSuccess = !!successState;
  return (
    <FolhaOuBalao
      aberto={open}
      onFechar={() => {
        if (!inSuccess) onClose();
      }}
      titulo={title}
      classeBalao=""
      papel="dialog"
      noComputador="janela"
    >
      {inSuccess ? (
        <div className="pn-editar-ok" role="status">
          <span className="pn-editar-ok-ic" aria-hidden="true">
            <svg width="44" height="44" viewBox="0 0 24 24">
              <path
                d="M5 12.5l4.5 4.5L19 7.5"
                fill="none"
                stroke="#121212"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <strong className="pn-editar-ok-titulo">{successState.title}</strong>
        </div>
      ) : (
        <div className="pn-editar">
          {description && <p className="pn-editar-texto">{description}</p>}
          {children}
        </div>
      )}
    </FolhaOuBalao>
  );
}
