/**
 * ConfirmModal
 *
 * Propósito: a confirmação de sim/não das telas Loja, Minha conta e Equipe. Desde 11/12/2026 é só um
 *   atalho pra JanelaConfirmar do design novo (antes tinha o desenho do design antigo, com ícone e botões
 *   de antes) — quem chama continua igual.
 * Regras importantes: `confirmVariant`/`variant` "danger" = botão vermelho; o resto, preto.
 */
"use client";

import { JanelaConfirmar } from "@/features/flashcar/painel/JanelaConfirmar";

export interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "default" | "danger";
  confirmVariant?: "default" | "danger";
  loading?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onClose?: () => void;
  onCancel?: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  variant,
  confirmVariant,
  loading,
  error,
  onConfirm,
  onClose,
  onCancel,
}: ConfirmModalProps): JSX.Element | null {
  return (
    <JanelaConfirmar
      aberta={open}
      titulo={title}
      texto={description}
      rotuloConfirmar={confirmLabel}
      rotuloCancelar={cancelLabel}
      perigo={(confirmVariant ?? variant) === "danger"}
      carregando={loading}
      erro={error}
      onConfirmar={onConfirm}
      onCancelar={onClose ?? onCancel ?? ((): void => undefined)}
    />
  );
}
