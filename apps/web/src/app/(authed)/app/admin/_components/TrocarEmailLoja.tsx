/**
 * TrocarEmailLoja
 *
 * Propósito: a janela em que o admin troca o e-mail com que o dono da loja entra no sistema.
 * Contexto: "⋯" de cada loja em Unidades (MenuLoja). Pedido de 15/12/2026.
 * Regras importantes: é o login do dono, não o e-mail comercial da loja (esse a própria loja edita). Quem
 *   decide é a API: e-mail que já tem conta é recusado, as sessões caem, a senha continua e a pessoa é avisada
 *   no e-mail novo. Dono de mais de uma unidade muda em todas, e a janela diz isso antes.
 * A11y: a mesma janela de editar do painel (EditFieldModal): rótulo no campo, Enter salva, erro com role="alert".
 */
"use client";

import { useEffect, useRef, useState } from "react";

import type { AdminStoreItem, TrocarEmailDoDonoResponse } from "@radar/types";

import { AvisoErro, Button, FormField, Input } from "@/features/flashcar/painel/campos";
import { toFriendlyError } from "@/lib/error-messages";
import { storesApi } from "@/lib/stores-api";

import { EditFieldModal } from "../../configuracao/_components/EditFieldModal";

const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface TrocarEmailLojaProps {
  aberta: boolean;
  loja: AdminStoreItem;
  onFechar: () => void;
  onTrocou: (resposta: TrocarEmailDoDonoResponse) => void;
}

export function TrocarEmailLoja({
  aberta,
  loja,
  onFechar,
  onTrocou,
}: TrocarEmailLojaProps): JSX.Element {
  const atual = loja.ownerEmail ?? "";
  const [email, setEmail] = useState(atual);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [trocado, setTrocado] = useState(false);
  const pedindo = useRef(false); // Enter + toque no Salvar no mesmo instante mandavam dois pedidos

  useEffect(() => {
    if (!aberta) return;
    setEmail(atual);
    setErro(null);
    setSalvando(false);
    setTrocado(false);
    // só ao abrir: depois de salvar, o e-mail da linha muda com a janela ainda na tela de "deu certo"
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberta]);

  const limpo = email.trim().toLowerCase();
  const pode = EMAIL_OK.test(limpo) && limpo !== atual && !salvando;

  const salvar = async (): Promise<void> => {
    if (!pode || pedindo.current) return;
    pedindo.current = true;
    setErro(null);
    setSalvando(true);
    try {
      const resposta = await storesApi.trocarEmailDoDono(loja.id, limpo);
      setTrocado(true);
      onTrocou(resposta);
      setTimeout(onFechar, 1500);
    } catch (err) {
      setErro(toFriendlyError(err));
      setSalvando(false);
    } finally {
      pedindo.current = false;
    }
  };

  return (
    <EditFieldModal
      open={aberta}
      title="Trocar e-mail"
      description={`${loja.name} · ${loja.city}/${loja.state}`}
      onClose={() => {
        if (!salvando) onFechar();
      }}
      successState={trocado ? { title: "E-mail trocado!" } : null}
    >
      <FormField label="E-mail de entrada" htmlFor="email-do-dono">
        <Input
          id="email-do-dono"
          type="email"
          inputMode="email"
          autoComplete="off"
          maxLength={255}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (erro) setErro(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") void salvar();
          }}
          disabled={salvando}
        />
      </FormField>

      <p className="ad-janela-texto">
        A conta sai dos aparelhos e passa a entrar com o e-mail novo, com a mesma senha. A gente
        avisa nesse e-mail.
        {loja.ownerStoreCount > 1 && (
          <strong> Muda nas {loja.ownerStoreCount} unidades dessa conta.</strong>
        )}
      </p>

      {erro && <AvisoErro key={erro}>{erro}</AvisoErro>}

      <div className="edit-modal-foot">
        <Button variant="ghost" onClick={onFechar} disabled={salvando}>
          Cancelar
        </Button>
        <Button variant="primary" onClick={() => void salvar()} disabled={!pode} loading={salvando}>
          {salvando ? "Salvando…" : "Salvar"}
        </Button>
      </div>
    </EditFieldModal>
  );
}
