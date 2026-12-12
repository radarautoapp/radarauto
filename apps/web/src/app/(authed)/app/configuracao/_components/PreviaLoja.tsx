/**
 * PreviaLoja
 *
 * Propósito: "Como aparece no anúncio" — o pedaço da loja no cartão preto da página do carro, montado
 *   com os dados de agora (logo ou iniciais, nome, Verificada, avaliação, cidade; o ano da loja saiu em
 *   12/12/2026, como no anúncio).
 * Contexto: coluna da direita da tela Loja (/app/configuracao), no computador; no celular fica em cima.
 * Regras importantes: espelha o CartaoFechar da página do carro (avaliação "Nova" sem
 *   nota). É só a prévia: o botão do WhatsApp não faz nada aqui.
 * A11y: região com rótulo; o botão de mentira fica fora da navegação (aria-hidden).
 */
"use client";

import type { PublicStore } from "@radar/types";

import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";

import { logoDaLoja } from "./LogoLinha";

export function PreviaLoja({ store }: { store: PublicStore }): JSX.Element {
  const logo = logoDaLoja(store);
  const tiles: [string, string][] = [
    ["Avaliação", store.rating > 0 ? `${store.rating.toFixed(1).replace(".", ",")} ★` : "Nova"],
    ["Cidade", store.city],
  ];
  return (
    <div className="lj-previa-cartao">
      <div className="lj-previa-topo">
        <span className="lj-logo">
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt="" />
          ) : (
            store.initials
          )}
        </span>
        <span className="lj-previa-nome">
          <strong>{store.name}</strong>
          {store.verified && (
            <span className="lj-verificada">
              <IconeDuo nome="check" tamanho={14} tom="verde" />
              Verificada
            </span>
          )}
        </span>
      </div>
      <div className="lj-previa-tiles">
        {tiles.map(([rotulo, valor]) => (
          <span key={rotulo} className="lj-previa-tile">
            <span>{rotulo}</span>
            <b>{valor}</b>
          </span>
        ))}
      </div>
      <span className="lj-previa-zap" aria-hidden="true">
        <IconeDuo nome="chat" tamanho={20} tom="amarelo" />
        Chamar no WhatsApp
      </span>
    </div>
  );
}
