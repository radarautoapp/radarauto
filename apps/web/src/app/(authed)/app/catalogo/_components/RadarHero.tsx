/**
 * RadarHero
 *
 * Propósito: o topo do Radar — o radar vermelho girando com as oportunidades (carros bem abaixo
 *   da FIPE que a engine achou) como bolinhas clicáveis, o total de carros no radar, os filtros
 *   ativos (removíveis) e o botão Ajustar; ao lado, o cartão preto da economia do mês.
 * Contexto: tela /app/catalogo (CatalogPage). Desenho: "Painel · A refinado · com o menu do C".
 * Regras importantes: só apresentação; os números vêm da resposta do catálogo (total e
 *   opportunities). A economia do mês ainda não existe no sistema, então o cartão diz "Em breve".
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
  chips: FiltroAtivo[];
  onLimpar: () => void;
  onAjustar: () => void;
}

export function RadarHero(props: RadarHeroProps): JSX.Element {
  const { total, carregando, oportunidades, chips, onLimpar, onAjustar } = props;
  const comFoto = oportunidades.filter((o) => !!o.coverPhoto).slice(0, POSICOES.length);
  return (
    <div className="rd-topo">
      <section className="rd-radar" aria-label="Seu radar">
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
          {oportunidades.length > 0 && (
            <span className="rd-opp">
              <IconeDuo nome="bolt" tamanho={16} tom="vermelho" />
              {oportunidades.length} bem abaixo da FIPE
            </span>
          )}
          <span className="rd-num-linha">
            <span className="rd-total">{carregando ? "…" : total.toLocaleString("pt-BR")}</span>
            <span className="rd-total-rot">
              carros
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
          aria-label="Ajustar o radar"
        >
          <IconeDuo nome="filtro" tamanho={20} tom="preto" />
          <span className="rd-ajustar-txt">Ajustar</span>
          {chips.length > 0 && <span className="rd-ajustar-n">{chips.length}</span>}
        </button>
      </section>

      <section className="rd-eco" aria-label="Economia do mês">
        <span className="rd-eco-rot">Economia do mês</span>
        <span className="rd-eco-num">Em breve</span>
        <span className="rd-eco-txt">
          Quanto você economizou abaixo da FIPE nas compras vai aparecer aqui.
        </span>
      </section>
    </div>
  );
}
