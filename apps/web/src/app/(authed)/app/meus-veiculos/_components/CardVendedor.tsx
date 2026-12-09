/**
 * CardVendedor
 *
 * Propósito: o card A do design system virado pro vendedor — a foto é o card, com a etiqueta da
 *   FIPE e a situação do anúncio no lugar do coração; a ficha branca traz nome, ano/km, preço, os
 *   números (visualizações e favoritos) e as ações (compartilhar no WhatsApp quando está no ar,
 *   editar, pausar/reativar e o "⋯").
 * Contexto: grade de /app/meus-veiculos. Desenho aprovado: "Meus veículos · A · Vitrine da loja".
 *   Classes do card do Radar (pv-*) + as do vendedor (mv-*, em meus-veiculos.css).
 * Regras importantes: só mostra e chama os callbacks da página, com as regras de antes: aprovar só
 *   quem pode (canApprove) e com o carro pendente; pausar/reativar só ativo ou pausado; vender a
 *   partir de ativo/pausado e reverter quando vendido. O backend valida tudo de novo.
 * A11y: cada botão diz o nome do carro; o "⋯" tem aria-expanded e fecha com Esc ou clique fora.
 *   No celular o "⋯" abre de baixo (FolhaOuBalao); no computador, balão.
 */
"use client";

import { useEffect, useState } from "react";

import type { VehicleListItem } from "@radar/types";

import { IconeDuo, type NomeIcone, type TomIcone } from "@/features/flashcar/painel/IconeDuo";
import { usePopAberto } from "@/features/flashcar/painel/usePopAberto";

import { faltaPraSair } from "./VitrineLoja";
import { FolhaOuBalao } from "@/features/flashcar/painel/FolhaOuBalao";
import { compartilharCarro } from "@/lib/compartilhar-carro";

const brl = (cents: number): string =>
  (cents / 100).toLocaleString("pt-BR", { maximumFractionDigits: 0 });

interface Situacao {
  texto: string;
  classe: string;
  icone?: NomeIcone;
  tom?: TomIcone;
}

function situacao(v: VehicleListItem, podeAprovar: boolean): Situacao {
  switch (v.status) {
    case "ACTIVE": {
      const sai = faltaPraSair(v.expiresAt);
      if (sai?.perto)
        return { texto: `Sai em ${sai.texto}`, classe: "urgente", icone: "clock", tom: "vermelho" };
      return {
        texto: sai ? `No ar · ${sai.texto}` : "No ar",
        classe: "ar",
        icone: "clock",
        tom: "verde",
      };
    }
    case "PENDING":
      return { texto: podeAprovar ? "Aguardando você" : "Aguardando aprovação", classe: "espera" };
    case "INACTIVE":
      return { texto: "Pausado", classe: "pausado", icone: "pause", tom: "cinza" };
    case "SOLD":
      return { texto: "Vendido", classe: "vendido" };
    case "EXPIRED":
      return { texto: "Expirado", classe: "alerta" };
    case "BLOCKED":
      return { texto: "Bloqueado", classe: "alerta" };
    default:
      return { texto: "Rascunho", classe: "pausado" };
  }
}

export interface CardVendedorProps {
  vehicle: VehicleListItem;
  canApprove: boolean;
  approving: boolean;
  busy: boolean;
  onApprove: () => void;
  onEdit: () => void;
  onTogglePause: () => void;
  onToggleSold: () => void;
  onDelete: () => void;
  /** Nome da loja, pra mensagem de compartilhar (sem ele, vai "Flashcar"). */
  loja?: string | null;
}

export function CardVendedor(props: CardVendedorProps): JSX.Element {
  const { vehicle: v, canApprove, approving, busy, onApprove, onEdit, onTogglePause } = props;
  const sit = situacao(v, canApprove);
  const nome = `${v.brand} ${v.model}`;
  const ativo = v.status === "ACTIVE";
  const vendido = v.status === "SOLD";
  const podePausar = ativo || v.status === "INACTIVE";
  const aprovarAqui = canApprove && v.pendingApproval;
  const diff = v.fipe > 0 ? Math.round(((v.price - v.fipe) / v.fipe) * 100) : 0;

  return (
    <article className={`pv-card mv-card${busy ? " ocupada" : ""}${vendido ? " vendido" : ""}`}>
      <div className="pv-foto">
        {v.coverPhoto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={v.coverPhoto} alt={`${nome} ${v.year}`} />
        ) : (
          <IconeDuo nome="car" tamanho={44} tom="cinza" />
        )}
        {vendido && (
          <span className="mv-carimbo" aria-hidden="true">
            VENDIDO
          </span>
        )}
        {diff < 0 && <span className="pv-etiqueta">{diff}% FIPE</span>}
        <span className={`mv-situacao ${sit.classe}`}>
          {sit.icone && <IconeDuo nome={sit.icone} tamanho={16} tom={sit.tom} />}
          {sit.texto}
        </span>
      </div>

      <div className="pv-ficha">
        <h3>{nome}</h3>
        <span className="pv-meta">
          {v.year} · {v.km.toLocaleString("pt-BR")} km
        </span>
        <div className="pv-preco">
          <strong>R$ {brl(v.price)}</strong>
          {v.fipe > 0 && <s>FIPE R$ {brl(v.fipe)}</s>}
        </div>

        <div className="mv-card-pe">
          {aprovarAqui ? (
            <>
              <span className="mv-quem">
                por <strong>{v.createdByName}</strong>
              </span>
              <button type="button" className="mv-aprovar" onClick={onApprove} disabled={approving}>
                <IconeDuo nome="check" tamanho={18} tom="fav" />
                {approving ? "Aprovando…" : "Aprovar"}
              </button>
            </>
          ) : (
            <>
              <span className="mv-numeros">
                <span title="Visualizações">
                  <IconeDuo nome="eye" tamanho={18} tom="cinza" />
                  {v.views.toLocaleString("pt-BR")}
                  <span className="sr-only"> visualizações</span>
                </span>
                <span title="Favoritos">
                  <IconeDuo nome="heart" tamanho={18} tom="cinza" />
                  {v.favorites.toLocaleString("pt-BR")}
                  <span className="sr-only"> favoritos</span>
                </span>
              </span>
              <span className="mv-acoes">
                {ativo && <BotaoCompartilhar carro={v} loja={props.loja} nome={nome} />}
                <button
                  type="button"
                  className="mv-redondo"
                  aria-label={`Editar ${nome}`}
                  title="Editar"
                  onClick={onEdit}
                  disabled={busy}
                >
                  <IconeDuo nome="edit" tamanho={20} />
                </button>
                {podePausar && (
                  <button
                    type="button"
                    className="mv-redondo"
                    aria-label={`${ativo ? "Pausar" : "Reativar"} ${nome}`}
                    title={ativo ? "Pausar anúncio" : "Reativar anúncio"}
                    onClick={onTogglePause}
                    disabled={busy}
                  >
                    <IconeDuo nome={ativo ? "pause" : "bolt"} tamanho={20} />
                  </button>
                )}
                <MaisAcoes {...props} nome={nome} />
              </span>
            </>
          )}
        </div>
      </div>
    </article>
  );
}

/**
 * Compartilhar o anúncio no WhatsApp (contatos ou grupos), igual ao da página do carro: no celular
 * abre o menu do aparelho; no computador copia a mensagem e o botão vira um ✓ por 2 s.
 * Só pra carro no ar (o link público /v/<id> só abre anúncio na vitrine).
 */
function BotaoCompartilhar({
  carro,
  loja,
  nome,
}: {
  carro: VehicleListItem;
  loja?: string | null;
  nome: string;
}): JSX.Element {
  const [copiado, setCopiado] = useState(false);
  useEffect(() => {
    if (!copiado) return;
    const t = setTimeout(() => setCopiado(false), 2200);
    return () => clearTimeout(t);
  }, [copiado]);
  return (
    <button
      type="button"
      className={`mv-redondo${copiado ? " ok" : ""}`}
      aria-label={copiado ? `Anúncio de ${nome} copiado` : `Compartilhar ${nome}`}
      title={copiado ? "Copiado! É só colar no WhatsApp." : "Compartilhar no WhatsApp"}
      onClick={() =>
        void compartilharCarro(carro, loja).then((r) => {
          if (r === "copiado") setCopiado(true);
        })
      }
    >
      <IconeDuo nome={copiado ? "check" : "share"} tamanho={20} tom={copiado ? "verde" : "claro"} />
      <span className="sr-only" aria-live="polite">
        {copiado ? "Copiado. É só colar no WhatsApp." : ""}
      </span>
    </button>
  );
}

/** O "⋯" de cada carro: vender/reverter e excluir. */
function MaisAcoes({
  vehicle: v,
  busy,
  onToggleSold,
  onDelete,
  nome,
}: CardVendedorProps & { nome: string }): JSX.Element {
  const { aberto, setAberto, raiz } = usePopAberto();
  const vendido = v.status === "SOLD";
  const podeVender = v.status === "ACTIVE" || v.status === "INACTIVE";
  const escolher = (acao: () => void) => (): void => {
    setAberto(false);
    acao();
  };

  return (
    <div ref={raiz} className="pn-pop-raiz">
      <button
        type="button"
        className="mv-redondo"
        aria-label={`Mais ações de ${nome}`}
        aria-expanded={aberto}
        onClick={() => setAberto((a) => !a)}
        disabled={busy}
      >
        <IconeDuo nome="more" tamanho={20} tom="amarelo" />
      </button>
      <FolhaOuBalao
        aberto={aberto}
        onFechar={() => setAberto(false)}
        titulo={nome}
        classeBalao="pn-pop mv-pop"
        raiz={raiz}
      >
        <>
          {(podeVender || vendido) && (
            <button
              type="button"
              role="menuitem"
              className="pn-pop-item"
              onClick={escolher(onToggleSold)}
            >
              <IconeDuo nome="money" tamanho={20} />
              {vendido ? "Reverter venda" : "Marcar como vendido"}
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            className="pn-pop-item mv-pop-excluir"
            onClick={escolher(onDelete)}
          >
            <IconeDuo nome="trash" tamanho={20} />
            Excluir
          </button>
        </>
      </FolhaOuBalao>
    </div>
  );
}
