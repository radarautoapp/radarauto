/**
 * VitrineLoja
 *
 * Propósito: o topo de Meus veículos — o radar vermelho com os carros da loja que estão no ar
 *   ("no radar dos compradores"), quantos estão no ar, atalhos pras outras situações e qual sai do
 *   ar primeiro; ao lado, o cartão preto com as visualizações e os favoritos dos carros.
 * Contexto: /app/meus-veiculos. Desenho aprovado no canvas: "Meus veículos · A · Vitrine da loja".
 *   Usa as mesmas classes do topo do Radar (rd-*), pra as duas telas serem a mesma peça.
 * Regras importantes: só apresentação, tudo calculado da lista que a página já carregou (status,
 *   expiresAt, views, favorites). "Aguardando você" só pra quem aprova; os outros veem "aprovação".
 * A11y: os atalhos são botões que filtram a lista; o radar é decorativo.
 */
"use client";

import Link from "next/link";

import type { VehicleListItem } from "@radar/types";

import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";
import { apelidoModelo } from "@/lib/apelido-modelo";

export type FiltroSituacao = "ACTIVE" | "PENDING" | "INACTIVE" | "SOLD";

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
];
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
  podeAprovar: boolean;
  onFiltrar: (f: FiltroSituacao) => void;
  linkVisitas?: string;
}

export function VitrineLoja({
  veiculos,
  podeAprovar,
  onFiltrar,
  linkVisitas,
}: VitrineLojaProps): JSX.Element {
  const doStatus = (s: string): VehicleListItem[] => veiculos.filter((v) => v.status === s);
  // no ar, do que sai primeiro pro que sai por último
  const noAr = doStatus("ACTIVE").sort(
    (a, b) => new Date(a.expiresAt ?? "9999").getTime() - new Date(b.expiresAt ?? "9999").getTime(),
  );
  const noRadar = noAr.filter((v) => !!v.coverPhoto).slice(0, POSICOES.length);
  const primeiro = noAr[0];
  const sai = primeiro ? faltaPraSair(primeiro.expiresAt) : null;
  const atalhos: { f: FiltroSituacao; texto: string; amarelo?: boolean }[] = [];
  const nPend = doStatus("PENDING").length;
  if (nPend > 0)
    atalhos.push({
      f: "PENDING",
      texto: `${nPend} aguardando ${podeAprovar ? "você" : "aprovação"}`,
      amarelo: true,
    });
  const nPaus = doStatus("INACTIVE").length;
  if (nPaus > 0) atalhos.push({ f: "INACTIVE", texto: conta(nPaus, "pausado", "pausados") });
  const nVend = doStatus("SOLD").length;
  if (nVend > 0) atalhos.push({ f: "SOLD", texto: conta(nVend, "vendido", "vendidos") });

  const visualizacoes = veiculos.reduce((t, v) => t + v.views, 0);
  const favoritos = veiculos.reduce((t, v) => t + v.favorites, 0);
  const maisVistos = [...veiculos]
    .filter((v) => !!v.coverPhoto)
    .sort((a, b) => b.views - a.views)
    .slice(0, 4);

  return (
    <div className="rd-topo">
      <section className="rd-radar mv-radar" aria-label="Seus carros no radar dos compradores">
        <span className="rd-escopo" aria-hidden="true">
          <span className="rd-anel rd-anel-1" />
          <span className="rd-anel rd-anel-2" />
          <span className="rd-anel rd-anel-3" />
          <span className="rd-cruz-v" />
          <span className="rd-cruz-h" />
          <span className="rd-varre" />
          {noRadar.length === 0 &&
            PONTOS.map(([x, y]) => (
              <span
                key={`${x}-${y}`}
                className="rd-ponto"
                style={{ left: `${x}%`, top: `${y}%` }}
              />
            ))}
          {noRadar.map((v, i) => {
            const urgente = v.id === primeiro?.id && !!sai?.perto;
            return (
              <span
                key={v.id}
                className={`rd-blip${urgente ? " mv-urgente" : ""}`}
                style={{ left: `${POSICOES[i]?.[0]}%`, top: `${POSICOES[i]?.[1]}%` }}
              >
                {!urgente && <span className="rd-onda" />}
                <span className="rd-blip-foto">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={v.coverPhoto ?? ""} alt="" />
                </span>
              </span>
            );
          })}
          <span className="rd-centro" />
        </span>

        <div className="rd-num">
          <span className="rd-opp mv-ao-vivo">
            <span className="mv-vivo" aria-hidden="true" />
            No radar dos compradores
          </span>
          <span className="rd-num-linha">
            <span className="rd-total">{noAr.length}</span>
            <span className="rd-total-rot">
              {noAr.length === 1 ? "carro seu" : "carros seus"}
              <br />
              no ar
            </span>
          </span>
        </div>

        {atalhos.length > 0 && (
          <div className="rd-chips">
            {atalhos.map((a) => (
              <button
                key={a.f}
                type="button"
                className={`rd-chip mv-atalho${a.amarelo ? " amarelo" : ""}`}
                onClick={() => onFiltrar(a.f)}
              >
                {a.texto}
              </button>
            ))}
          </div>
        )}

        {primeiro && sai && (
          <span className={`mv-sai${sai.perto ? " perto" : ""}`}>
            <span className="mv-sai-foto">
              {primeiro.coverPhoto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={primeiro.coverPhoto} alt="" />
              ) : (
                <IconeDuo nome="clock" tamanho={18} tom="preto" />
              )}
            </span>
            <span className="mv-sai-txt">
              {apelidoModelo(primeiro.model)} sai em {sai.texto}
            </span>
          </span>
        )}
      </section>

      <section className="rd-eco mv-eco" aria-label="Visualizações dos seus carros">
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
    </div>
  );
}
