/**
 * RadarHero
 *
 * Propósito: o topo do Radar — o radar vermelho girando com as oportunidades (carros bem abaixo
 *   da FIPE que a engine achou) como bolinhas clicáveis, o total de carros no radar, os filtros
 *   ativos (removíveis) e o botão Filtrar (era "Ajustar" até 10/12/2026). O cartão "Economia do mês" saiu
 *   em 09/12/2026 (pedido dele): o radar ocupa a largura toda. Faixa baixa desde 10/12/2026 (pedido dele):
 *   uma linha só no computador; no celular uma linha com o Filtrar só no ícone, e os filtros embaixo só
 *   quando há filtro ligado (rd-sem-filtros).
 * Contexto: tela /app/catalogo (CatalogPage). Desenho: "Painel · A refinado · com o menu do C".
 * Regras importantes: só apresentação; os números vêm da resposta do catálogo (total e
 *   opportunities).
 * A11y: cada bolinha é um link com o nome do carro; anéis e varredura são decorativos.
 */
"use client";

import Link from "next/link";

import type { CatalogItem } from "@radar/types";

import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";

const POSICOES: [number, number][] = [
  [67, 27],
  [27, 60],
  [71, 70],
  [37, 29],
];
const PONTOS: [number, number][] = [
  [62, 22],
  [24, 58],
  [70, 66],
  [40, 30],
  [80, 42],
];

export interface FiltroAtivo {
  key: string;
  label: string;
  clear: () => void;
}

interface RadarHeroProps {
  total: number;
  carregando: boolean;
  oportunidades: CatalogItem[];
  /** Quantos estão bem abaixo da FIPE ao todo (`oportunidades` traz só os primeiros). */
  totalBemAbaixo: number;
  chips: FiltroAtivo[];
  onLimpar: () => void;
  onAjustar: () => void;
}

export function RadarHero(props: RadarHeroProps): JSX.Element {
  const { total, carregando, oportunidades, totalBemAbaixo, chips, onLimpar, onAjustar } = props;
  const comFoto = oportunidades.filter((o) => !!o.coverPhoto).slice(0, POSICOES.length);
  return (
    <div className="rd-topo rd-topo-cheio">
      <section
        className={`rd-radar rd-radar-comprador${chips.length === 0 ? " rd-sem-filtros" : ""}`}
        aria-label="Seu radar"
      >
        <span className="rd-escopo">
          <span className="rd-anel rd-anel-1" aria-hidden="true" />
          <span className="rd-anel rd-anel-2" aria-hidden="true" />
          <span className="rd-anel rd-anel-3" aria-hidden="true" />
          <span className="rd-cruz-v" aria-hidden="true" />
          <span className="rd-cruz-h" aria-hidden="true" />
          <span className="rd-varre" aria-hidden="true" />
          {comFoto.length === 0 &&
            PONTOS.map(([x, y]) => (
              <span
                key={`${x}-${y}`}
                className="rd-ponto"
                style={{ left: `${x}%`, top: `${y}%` }}
                aria-hidden="true"
              />
            ))}
          {comFoto.map((o, i) => (
            <Link
              key={o.id}
              href={`/app/catalogo/${o.id}`}
              prefetch={false}
              className="rd-blip"
              style={{ left: `${POSICOES[i]?.[0]}%`, top: `${POSICOES[i]?.[1]}%` }}
              aria-label={`${o.brand} ${o.model}, ${o.diff}% da FIPE`}
            >
              <span className="rd-onda" aria-hidden="true" />
              <span className="rd-blip-foto">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={o.coverPhoto ?? ""} alt="" />
              </span>
            </Link>
          ))}
          <span className="rd-centro" aria-hidden="true" />
        </span>

        <div className="rd-num">
          {totalBemAbaixo > 0 && (
            <span className="rd-opp">
              <IconeDuo nome="bolt" tamanho={16} tom="vermelho" />
              {totalBemAbaixo} bem abaixo da FIPE
            </span>
          )}
          <span className="rd-num-linha">
            <span className="rd-total">{carregando ? "…" : total.toLocaleString("pt-BR")}</span>
            <span className="rd-total-rot">
              {total === 1 ? "carro" : "carros"}
              <br />
              no radar
            </span>
          </span>
        </div>

        <div className="rd-chips">
          {chips.length === 0 ? (
            <span className="rd-chip">Sem filtros</span>
          ) : (
            chips.map((c) => (
              <span key={c.key} className="rd-chip">
                {c.label}
                <button type="button" onClick={c.clear} aria-label={`Remover ${c.label}`}>
                  ×
                </button>
              </span>
            ))
          )}
          {chips.length > 1 && (
            <button type="button" className="rd-limpar" onClick={onLimpar}>
              Limpar
            </button>
          )}
        </div>

        <button
          type="button"
          className="rd-ajustar"
          onClick={onAjustar}
          aria-label="Filtrar os carros"
        >
          <IconeDuo nome="filtro" tamanho={20} tom="preto" />
          <span className="rd-ajustar-txt">Filtrar</span>
          {chips.length > 0 && <span className="rd-ajustar-n">{chips.length}</span>}
        </button>
      </section>
    </div>
  );
}
