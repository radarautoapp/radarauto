/**
 * VitrineLoja
 *
 * Propósito: o topo de Meus veículos — uma faixa preta com as visualizações e os favoritos dos carros
 *   da loja, as fotos dos mais vistos e o "Ver visitas". O radar vermelho saiu em 10/12/2026 (pedido
 *   do Matheus): os atalhos dele já estão nas pílulas de "Seus anúncios" e o "sai em" em cada card.
 * Contexto: /app/meus-veiculos. Classes do cartão preto do Radar (rd-eco) + mv-eco/mv-faixa.
 * Regras importantes: só apresentação, tudo calculado da lista que a página já carregou (views,
 *   favorites, capa). faltaPraSair() fica aqui porque o card usa.
 * A11y: o "Ver visitas" é link; as fotos são decorativas.
 */
"use client";

import Link from "next/link";

import type { VehicleListItem } from "@radar/types";

const TRES_HORAS = 3 * 3_600_000;

/** "1h", "45min": o que falta pra janela de 24 h do anúncio fechar. */
export function faltaPraSair(expiresAt: string | null): { texto: string; perto: boolean } | null {
  if (!expiresAt) return null;
  const ms = new Date(expiresAt).getTime() - Date.now();
  if (ms <= 0) return { texto: "agora", perto: true };
  const horas = Math.floor(ms / 3_600_000);
  return {
    texto: horas >= 1 ? `${horas}h` : `${Math.max(1, Math.floor(ms / 60_000))}min`,
    perto: ms < TRES_HORAS,
  };
}

const conta = (n: number, um: string, varios: string): string => `${n} ${n === 1 ? um : varios}`;

interface VitrineLojaProps {
  veiculos: VehicleListItem[];
  linkVisitas?: string;
}

export function VitrineLoja({ veiculos, linkVisitas }: VitrineLojaProps): JSX.Element {
  const visualizacoes = veiculos.reduce((t, v) => t + v.views, 0);
  const favoritos = veiculos.reduce((t, v) => t + v.favorites, 0);
  const maisVistos = [...veiculos]
    .filter((v) => !!v.coverPhoto)
    .sort((a, b) => b.views - a.views)
    .slice(0, 4);

  return (
    <section className="rd-eco mv-eco mv-faixa" aria-label="Visualizações dos seus carros">
      <span className="mv-eco-txt">
        <span className="rd-eco-rot">Visualizações dos seus carros</span>
        <span className="rd-eco-num mv-eco-num">{visualizacoes.toLocaleString("pt-BR")}</span>
        <span className="rd-eco-txt">e {conta(favoritos, "favorito", "favoritos")}</span>
      </span>
      <span className="mv-eco-fim">
        <span className="mv-bolas" aria-hidden="true">
          {maisVistos.map((v) => (
            <span key={v.id} className="mv-bola">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={v.coverPhoto ?? ""} alt="" />
            </span>
          ))}
        </span>
        {linkVisitas && (
          <Link href={linkVisitas} className="mv-eco-link">
            Ver visitas
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M5 12h14M13 6l6 6-6 6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
        )}
      </span>
    </section>
  );
}
