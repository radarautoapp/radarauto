/**
 * JanelaPublicar
 *
 * Propósito: publicar o carro que o funcionário cadastrou — o dono da loja define aqui o preço de
 *   venda, o que o comprador vê (10/12/2026). O preço do cadastro é o do cliente (o que o dono do carro
 *   pede): fica de referência, com a FIPE, e a conta mostra a margem e o % da FIPE conforme digita.
 * Contexto: Meus veículos, botão "Aprovar" do card. Janela no meio da tela no computador e folha de
 *   baixo no celular (FolhaOuBalao com noComputador="janela").
 * Regras importantes: o preço de venda começa vazio e é obrigatório (o dono decide; não copia o do
 *   cliente). A API confere de novo (POST /vehicles/:id/approve com { price }). Os gastos da
 *   Avaliação não aparecem aqui (pedido dele, 10/12/2026): ficam na edição do carro.
 * A11y: o campo tem rótulo; Enter publica; Esc, o X e o fundo fecham.
 */
"use client";

import { useEffect, useState } from "react";

import type { VehicleListItem } from "@radar/types";

import { FolhaOuBalao } from "@/features/flashcar/painel/FolhaOuBalao";
import { diffFipe } from "@/lib/faixas-fipe";
import { reaisDigitados } from "@/lib/reais";

const brl = (cents: number): string =>
  (cents / 100).toLocaleString("pt-BR", { maximumFractionDigits: 0 });

export interface JanelaPublicarProps {
  /** O carro aguardando; null = janela fechada. */
  carro: VehicleListItem | null;
  publicando: boolean;
  /** A API recusou ou não respondeu: a janela fica aberta, com o preço. */
  erro?: string | null;
  onPublicar: (precoDeVendaCentavos: number) => void;
  onFechar: () => void;
}

export function JanelaPublicar({
  carro,
  publicando,
  erro,
  onPublicar,
  onFechar,
}: JanelaPublicarProps): JSX.Element | null {
  const [reais, setReais] = useState<number | "">("");
  // cada carro começa com o campo vazio
  useEffect(() => setReais(""), [carro?.id]);

  if (!carro) return null;
  const venda = typeof reais === "number" ? reais * 100 : 0;
  const cliente = carro.clientPrice ?? carro.price ?? 0;
  const margem = venda > 0 && cliente > 0 ? venda - cliente : null;
  const fipe = venda > 0 && carro.fipe > 0 ? diffFipe(venda, carro.fipe) : null;

  return (
    <FolhaOuBalao
      aberto
      onFechar={onFechar}
      titulo={`Publicar ${carro.brand} ${carro.model}`}
      classeBalao=""
      papel="dialog"
      noComputador="janela"
    >
      <form
        className="mv-publicar"
        onSubmit={(e) => {
          e.preventDefault();
          if (venda > 0 && !publicando) onPublicar(venda);
        }}
      >
        <dl className="mv-publicar-refs">
          <div>
            <dt>Preço do cliente</dt>
            <dd>{cliente > 0 ? `R$ ${brl(cliente)}` : "—"}</dd>
          </div>
          <div>
            <dt>Tabela FIPE</dt>
            <dd>{carro.fipe > 0 ? `R$ ${brl(carro.fipe)}` : "—"}</dd>
          </div>
        </dl>
        <label className="mv-publicar-campo">
          <span className="mv-publicar-rot">Preço de venda</span>
          <span className="mv-publicar-caixa">
            <span aria-hidden="true">R$</span>
            <input
              inputMode="numeric"
              placeholder="0"
              aria-label="Preço de venda, em reais"
              value={reais === "" ? "" : reais.toLocaleString("pt-BR")}
              onChange={(e) => setReais(reaisDigitados(e.target.value))}
            />
          </span>
        </label>
        <p className="mv-publicar-conta" aria-live="polite">
          {margem !== null && (
            <span className={margem < 0 ? "negativa" : ""}>
              Margem: {margem < 0 ? "−" : ""}R$ {brl(Math.abs(margem))}
            </span>
          )}
          {fipe !== null && <span>{fipe <= 0 ? `${fipe}% FIPE` : `${fipe}% acima da FIPE`}</span>}
        </p>
        {erro && (
          <p className="pn-confirmar-erro" role="alert">
            {erro}
          </p>
        )}
        <button type="submit" className="mv-publicar-botao" disabled={venda <= 0 || publicando}>
          {publicando ? "Publicando…" : "Publicar anúncio"}
        </button>
      </form>
    </FolhaOuBalao>
  );
}
