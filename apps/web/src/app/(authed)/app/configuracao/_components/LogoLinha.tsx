/**
 * LogoLinha
 *
 * Propósito: a linha da logo no bloco "Sua loja": a logo (ou as iniciais), "Adicionar logo" quando
 *   não tem, ou trocar e remover quando tem.
 * Contexto: /app/configuracao (tela Loja). Substitui o antigo LogoCard; mesma lógica: EditLogoModal
 *   pra enviar e storesApi.removeLogo pra tirar (com confirmação).
 * A11y: a imagem tem alt com o nome da loja; os botões redondos têm rótulo.
 */
"use client";

import { useState } from "react";

import type { PublicStore } from "@radar/types";

import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";
import { toFriendlyError } from "@/lib/error-messages";
import { storesApi } from "@/lib/stores-api";

import { ConfirmModal } from "./ConfirmModal";
import { EditLogoModal } from "./EditLogoModal";

export interface LogoLinhaProps {
  store: PublicStore;
  onUpdated: () => void;
}

/** A logo com "cache buster" (força recarregar depois de trocar) ou as iniciais. */
export function logoDaLoja(store: PublicStore): string | null {
  return store.logoUrl ? `${store.logoUrl}?v=${new Date(store.updatedAt).getTime()}` : null;
}

export function LogoLinha({ store, onUpdated }: LogoLinhaProps): JSX.Element {
  const [enviando, setEnviando] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [removendo, setRemovendo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const logo = logoDaLoja(store);

  const remover = async (): Promise<void> => {
    setErro(null);
    setRemovendo(true);
    try {
      await storesApi.removeLogo();
      onUpdated();
      setConfirmar(false);
    } catch (err) {
      setErro(toFriendlyError(err));
    } finally {
      setRemovendo(false);
    }
  };

  return (
    <>
      <div className="lj-linha lj-linha-logo">
        <span className="lj-logo">
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt={`Logo de ${store.name}`} />
          ) : (
            store.initials
          )}
        </span>
        <span className="lj-linha-txt">
          <span className="lj-rotulo">Logo</span>
          {logo ? (
            <span className="lj-valor">Logo da loja</span>
          ) : (
            <span className="lj-vazio">Ainda não tem</span>
          )}
        </span>
        {logo ? (
          <span className="lj-acoes">
            <button
              type="button"
              className="lj-redondo"
              aria-label="Trocar a logo"
              title="Trocar"
              onClick={() => setEnviando(true)}
            >
              <IconeDuo nome="edit" tamanho={20} />
            </button>
            <button
              type="button"
              className="lj-redondo"
              aria-label="Remover a logo"
              title="Remover"
              onClick={() => {
                setErro(null);
                setConfirmar(true);
              }}
            >
              <IconeDuo nome="trash" tamanho={20} />
            </button>
          </span>
        ) : (
          <button type="button" className="lj-adicionar" onClick={() => setEnviando(true)}>
            <IconeDuo nome="plus" tamanho={16} tom="amarelo" />
            Adicionar logo
          </button>
        )}
      </div>

      <EditLogoModal open={enviando} onClose={() => setEnviando(false)} onUpdated={onUpdated} />
      <ConfirmModal
        open={confirmar}
        title="Remover logo da loja?"
        description="A loja voltará a exibir as iniciais. Você pode adicionar outro logo depois."
        confirmLabel="Remover logo"
        confirmVariant="danger"
        loading={removendo}
        error={erro}
        onConfirm={() => void remover()}
        onCancel={() => setConfirmar(false)}
      />
    </>
  );
}
