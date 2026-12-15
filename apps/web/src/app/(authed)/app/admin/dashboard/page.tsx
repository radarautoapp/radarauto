/**
 * /app/admin/dashboard — [ADMIN] Painel: a visão geral da plataforma.
 *
 * Visual: desenho aprovado "Admin · A · Torre de controle" — o radar vermelho com os carros no ar e
 * três quadrados (unidades ativas, inativas, interessados na semana); embaixo os cartões Crescimento,
 * Interessados por temperatura, Lojas com mais carros, Onde estão os carros e Vendas. O cartão de Receita
 * (assinaturas) saiu em 09/12/2026: a cobrança está desligada, ninguém paga.
 * Dados: os mesmos do AdminOverview (GET /stores/admin/overview); só leitura. "Inativos" = lojas
 * cadastradas menos as ativas (loja só vende desde 09/12/2026: inativa = não vende nem compra).
 * Regras importantes: só o admin vê (quem não é admin volta pro /app). Sem subtítulo.
 */
"use client";

export const dynamic = "force-dynamic";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import type { AdminOverview } from "@radar/types";

import { BotaoAvisos } from "@/features/flashcar/painel/BotaoAvisos";
import { toFriendlyError } from "@/lib/error-messages";
import { storesApi } from "@/lib/stores-api";
import { useAuthStore } from "@/stores/auth.store";

import { GraficoCrescimento, LegendaCrescimento } from "../_components/GraficoCrescimento";

const num = (n: number): string => n.toLocaleString("pt-BR");

/** Os pontinhos amarelos do radar (enfeite): posição em % do radar. */
const PONTOS: [number, number][] = [
  [30, 26],
  [70, 30],
  [24, 62],
  [64, 72],
  [48, 18],
  [80, 54],
  [40, 80],
  [56, 40],
];

function Cabecalho({ carregando, onAtualizar }: { carregando: boolean; onAtualizar: () => void }) {
  return (
    <div className="rd-cab">
      <div className="rd-cab-txt">
        <h1 className="pn-h1">Painel</h1>
        <button type="button" className="rd-atualizar" onClick={onAtualizar}>
          <span className={`rd-vivo${carregando ? " girando" : ""}`} aria-hidden="true" />
          {carregando ? "Atualizando…" : "Atualizado agora"}
        </button>
      </div>
      <BotaoAvisos className="pn-so-computador" />
    </div>
  );
}

function Heroi({ o }: { o: AdminOverview }): JSX.Element {
  const inativos = Math.max(0, o.storesTotal - o.storesApproved);
  return (
    <section className="ad-heroi" aria-label="Agora na Flashcar">
      <span className="rd-escopo" aria-hidden="true">
        <span className="rd-anel rd-anel-1" />
        <span className="rd-anel rd-anel-2" />
        <span className="rd-anel rd-anel-3" />
        <span className="rd-cruz-v" />
        <span className="rd-cruz-h" />
        <span className="rd-varre" />
        {PONTOS.map(([x, y]) => (
          <span key={`${x}-${y}`} className="rd-ponto" style={{ left: `${x}%`, top: `${y}%` }} />
        ))}
        <span className="rd-centro" />
      </span>
      <div className="ad-num">
        <Link href="/app/admin/carros?filtro=ativos" className="ad-num-linha">
          <span className="ad-num-n">{num(o.vehiclesActive)}</span>
          <span className="ad-num-rot">
            carros
            <br />
            no ar
          </span>
        </Link>
        <span className="ad-semana">+{num(o.vehiclesNew7d)} na semana</span>
      </div>
      <div className="ad-tiles">
        <Link href="/app/admin/lojistas?filtro=ativos" className="ad-tile">
          <span className="ad-tile-n">{num(o.storesApproved)}</span>
          {/* "unidades" no lugar de "lojistas" (11/12/2026, pedido dele) */}
          <span className="ad-tile-rot">
            {o.storesApproved === 1 ? "unidade ativa" : "unidades ativas"}
          </span>
        </Link>
        <Link href="/app/admin/lojistas?filtro=inativos" className="ad-tile ad-tile-destaque">
          <span className="ad-tile-n">{num(inativos)}</span>
          <span className="ad-tile-rot">{inativos === 1 ? "inativa" : "inativas"}</span>
        </Link>
        <div className="ad-tile">
          <span className="ad-tile-n">{num(o.leadsNew7d)}</span>
          <span className="ad-tile-rot">interessados na semana</span>
        </div>
      </div>
    </section>
  );
}

function Barra({
  rotulo,
  valor,
  total,
  cor,
}: {
  rotulo: string;
  valor: number;
  total: number;
  cor: string;
}) {
  return (
    <div>
      <span className="ad-barra-rot">
        <span>{rotulo}</span>
        <span>{num(valor)}</span>
      </span>
      <span className="ad-barra">
        <span style={{ width: `${(valor / Math.max(1, total)) * 100}%`, background: cor }} />
      </span>
    </div>
  );
}

function Numero({
  valor,
  rotulo,
  extra,
}: {
  valor: string;
  rotulo: string;
  extra?: string;
}): JSX.Element {
  return (
    <span className="ad-numero">
      <strong>{valor}</strong>
      <span>{rotulo}</span>
      {extra && <em className="ad-numero-extra">{extra}</em>}
    </span>
  );
}

function Cartoes({ o }: { o: AdminOverview }): JSX.Element {
  const funil = o.leadFunnel;
  const totalFunil = funil.hot + funil.warm + funil.cold;
  const maxLoja = Math.max(1, ...o.topStores.map((s) => s.activeVehicles));
  const maxEstado = Math.max(1, ...o.byState.map((s) => s.vehicles));
  const desconto =
    o.avgDiscountPercent !== null
      ? `${o.avgDiscountPercent.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`
      : "—";
  return (
    <>
      <div className="ad-linha ad-linha-2">
        <section className="ad-cartao">
          <div className="ad-tit">
            <h2>Crescimento</h2>
            <LegendaCrescimento />
          </div>
          <GraficoCrescimento dados={o.growth} />
        </section>
        <section className="ad-cartao">
          <div className="ad-tit">
            <h2>Interessados por temperatura</h2>
          </div>
          <div className="ad-barras">
            <Barra rotulo="Quentes" valor={funil.hot} total={totalFunil} cor="#DC3B3B" />
            <Barra rotulo="Mornos" valor={funil.warm} total={totalFunil} cor="#FCE61E" />
            <Barra rotulo="Frios" valor={funil.cold} total={totalFunil} cor="#D9D5CC" />
          </div>
          <span className="ad-divisa" />
          <div className="ad-numeros ad-numeros-2">
            <Numero valor={num(o.leadsTotal)} rotulo="interessados no total" />
            <Numero
              valor={num(o.buyersTotal)}
              rotulo="compradores"
              extra={`+${num(o.buyersNew7d)} na semana`}
            />
          </div>
        </section>
      </div>

      <div className="ad-linha ad-linha-3">
        <section className="ad-cartao">
          <div className="ad-tit">
            <h2>Lojas com mais carros</h2>
          </div>
          {o.topStores.length === 0 ? (
            <p className="ad-vazio">Nenhuma loja com carros no ar ainda.</p>
          ) : (
            <ol className="ad-ranking">
              {o.topStores.map((s, i) => (
                <li key={s.id}>
                  <span className="ad-ranking-pos">{i + 1}º</span>
                  <span className="ad-ranking-meio">
                    {/* a cidade, não o nome: as lojas da rede têm o mesmo nome (pedido deles, 15/12/2026) */}
                    <span className="ad-ranking-nome">
                      {s.city}/{s.state}
                    </span>
                    <span className="ad-barra">
                      <span
                        style={{
                          width: `${(s.activeVehicles / maxLoja) * 100}%`,
                          background: "#121212",
                        }}
                      />
                    </span>
                  </span>
                  <span className="ad-ranking-n">{num(s.activeVehicles)}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
        <section className="ad-cartao">
          <div className="ad-tit">
            <h2>Onde estão os carros</h2>
          </div>
          {o.byState.length === 0 ? (
            <p className="ad-vazio">Nenhum carro no ar ainda.</p>
          ) : (
            <div className="ad-estados">
              {o.byState.map((s) => (
                <div key={s.state} className="ad-estado">
                  <span className="ad-estado-uf">{s.state}</span>
                  <span className="ad-barra">
                    <span
                      style={{ width: `${(s.vehicles / maxEstado) * 100}%`, background: "#DC3B3B" }}
                    />
                  </span>
                  <span className="ad-estado-txt">
                    <strong>{num(s.vehicles)}</strong> {s.vehicles === 1 ? "carro" : "carros"} ·{" "}
                    {num(s.stores)} {s.stores === 1 ? "loja" : "lojas"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
        <section className="ad-cartao">
          <div className="ad-tit">
            <h2>Vendas</h2>
          </div>
          <div className="ad-numeros ad-numeros-coluna">
            <Numero valor={num(o.soldTotal)} rotulo="carros vendidos" />
            <Numero valor={num(o.soldThisMonth)} rotulo="vendidos no mês" />
            <Numero valor={desconto} rotulo="abaixo da FIPE, em média" />
          </div>
        </section>
      </div>
    </>
  );
}

export default function AdminDashboardPage(): JSX.Element {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const res = await storesApi.getOverview();
      setOverview(res);
    } catch (err) {
      setError(toFriendlyError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user && user.role !== "admin") {
      router.replace("/app");
      return;
    }
    if (user) void load();
  }, [user, router, load]);

  if (!user || user.role !== "admin") {
    return <div className="ad" />;
  }

  return (
    <div className="ad">
      <Cabecalho carregando={loading} onAtualizar={() => void load()} />

      {error && (
        <div className="ad-erro" role="alert">
          <span>{error}</span>
          <button type="button" className="ad-erro-botao" onClick={() => void load()}>
            Tentar de novo
          </button>
        </div>
      )}

      {!overview && loading && (
        <>
          <span className="ad-esq ad-esq-heroi" aria-hidden="true" />
          <div className="ad-linha ad-linha-2" aria-hidden="true">
            <span className="ad-esq ad-esq-cartao" />
            <span className="ad-esq ad-esq-cartao" />
          </div>
        </>
      )}

      {overview && (
        <>
          <Heroi o={overview} />
          <Cartoes o={overview} />
        </>
      )}
    </div>
  );
}
