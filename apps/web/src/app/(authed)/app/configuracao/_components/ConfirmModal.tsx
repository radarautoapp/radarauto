/**
 * ConfirmModal
 *
 * Variante do EditFieldModal pra confirmação de ações destrutivas.
 * Pequeno, focado em decisão sim/não. Suporta variant "danger".
 */
"use client";

import { AlertTriangle, X } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@radar/ui";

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
  const close = onClose ?? onCancel ?? ((): void => undefined);
  const kind = confirmVariant ?? variant ?? "default";
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape" && !loading) close();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close, loading]);

  if (!open) return null;

  return (
    <div
      className="edit-modal-backdrop"
      onClick={() => {
        if (!loading) close();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="edit-modal confirm-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 420 }}
      >
        <header className="edit-modal-head">
          <div style={{ flex: 1, minWidth: 0, display: "flex", gap: 12, alignItems: "flex-start" }}>
            {kind === "danger" && (
              <div className="confirm-ic confirm-ic-danger">
                <AlertTriangle size={20} />
              </div>
            )}
            <div style={{ flex: 1, minWidth: 0 }}>
              <h2 className="edit-modal-title">{title}</h2>
              <p className="edit-modal-desc">{description}</p>
            </div>
          </div>
          <button
            type="button"
            className="edit-modal-close"
            onClick={close}
            disabled={loading}
            aria-label="Fechar"
          >
            <X size={18} />
          </button>
        </header>
        <div className="edit-modal-body" style={{ paddingTop: 4 }}>
          <div
            className="edit-modal-foot"
            style={{ marginTop: 0, paddingTop: 0, borderTop: "none" }}
          >
            {error && (
              <p role="alert" style={{ color: "var(--danger)", fontSize: 13, margin: "0 0 12px" }}>
                {error}
              </p>
            )}
            <Button variant="ghost" onClick={close} disabled={loading}>
              {cancelLabel}
            </Button>
            <Button
              variant={kind === "danger" ? "danger" : "primary"}
              onClick={onConfirm}
              loading={loading}
              disabled={loading}
            >
              {loading ? "..." : confirmLabel}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
