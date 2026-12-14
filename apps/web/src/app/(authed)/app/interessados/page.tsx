/**
 * /app/interessados — Visualizações: quem se interessou pelos carros da loja (até 09/12/2026 era
 * /app/leads, que agora leva pra cá; na tela, "lead" se chama "interessado").
 * Só o dono e o gestor (os carros da loja toda); o negociador não abre (14/12/2026: o menu não tem e a
 * API recusa com NOT_ALLOWED; quem digitar o endereço volta pro início, lib/nav-config.ts).
 *
 * Visual: "Visualizações · B · Quentes primeiro" (quadro, 08/12). Três colunas — Quentes, Mornos,
 * Frios — com um cartão por interessado (CartaoInteressado), do mais quente pro mais frio; em cima,
 * as pílulas dos negociadores (quem cadastrou o carro; o dono e o gestor também entram) filtram as
 * colunas — eram os carros até 14/12/2026 ("vai chegar momento que tem muito carro e vai virar
 * bagunça"). Cada cartão continua mostrando o carro. No celular as colunas viram abas. Sem subtítulos.
 *
 * Lógica: a mesma de antes — GET /leads (leadsApi.list) traz, por carro, os interessados já
 * qualificados pelo backend (lead-score.ts). Loja sem Premium recebe PREMIUM_REQUIRED: a tela mostra
 * o "Desbloquear", que leva pra /app/planos (como o dos cards trancados do Radar).
 */
"use client";

export const dynamic = "force-dynamic";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import type { LeadItem, LeadsResponse, LeadVehicleGroup } from "@radar/types";

import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";
import { ApiClientError } from "@/lib/api";
import { toFriendlyError } from "@/lib/error-messages";
import { leadsApi } from "@/lib/leads-api";

import { CartaoInteressado } from "./_components/CartaoInteressado";
import { iniciais, TEMP_ROTULO, TEMPS, tempOf, type Temp } from "./_components/formato";

interface Cartao {
  lead: LeadItem;
  carro: LeadVehicleGroup;
}

export default function LeadsPage(): JSX.Element {
  const [data, setData] = useState<LeadsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [premiumLocked, setPremiumLocked] = useState(false);
  const [negociadorId, setNegociadorId] = useState<string | null>(null);
  const [aba, setAba] = useState<Temp>("hot");

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    setPremiumLocked(false);
    try {
      setData(await leadsApi.list());
    } catch (err) {
      if (err instanceof ApiClientError && err.code === "PREMIUM_REQUIRED") {
        setPremiumLocked(true);
      } else {
        setError(toFriendlyError(err));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const comInteresse = useMemo(() => data?.items.filter((it) => it.totalLeads > 0) ?? [], [data]);

  // Uma pílula por negociador com interessado, quem tem mais interessados primeiro.
  const negociadores = useMemo(() => {
    const porId = new Map<string, { id: string; name: string; total: number }>();
    for (const carro of comInteresse) {
      const n = carro.negociador;
      if (!n) continue;
      const atual = porId.get(n.id) ?? { id: n.id, name: n.name, total: 0 };
      atual.total += carro.totalLeads;
      porId.set(n.id, atual);
    }
    return [...porId.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  }, [comInteresse]);

  // Um cartão por interessado em cada carro, já separado por temperatura (mais pontos primeiro).
  const colunas = useMemo(() => {
    const porTemp: Record<Temp, Cartao[]> = { hot: [], warm: [], cold: [] };
    for (const carro of comInteresse) {
      if (negociadorId && carro.negociador?.id !== negociadorId) continue;
      for (const lead of carro.leads) porTemp[tempOf(lead.score)].push({ lead, carro });
    }
    for (const t of TEMPS) porTemp[t].sort((a, b) => b.lead.points - a.lead.points);
    return porTemp;
  }, [comInteresse, negociadorId]);

  if (loading) {
    return (
      <div className="vs" aria-busy="true">
        <div className="vs-colunas">
          {TEMPS.map((t) => (
            <div key={t} className="vs-col vs-esqueleto" aria-hidden="true">
              <span />
              <span />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (premiumLocked) {
    return (
      <div className="vs">
        <section className="vs-trancado">
          <span className="vs-trancado-icone">
            <IconeDuo nome="cadeado" tamanho={34} tom="preto" />
          </span>
          <h2 className="pn-h2">Veja quem quer os seus carros</h2>
          <Link href="/app/planos" className="vs-trancado-botao">
            Desbloquear
          </Link>
        </section>
      </div>
    );
  }

  if (error) {
    return (
      <div className="vs">
        <p className="vs-erro" role="alert">
          {error}
        </p>
        <button type="button" className="vs-de-novo" onClick={() => void load()}>
          Tentar de novo
        </button>
      </div>
    );
  }

  if (!data || data.items.length === 0 || comInteresse.length === 0) {
    const semCarro = !data || data.items.length === 0;
    return (
      <div className="vs">
        <section className="vs-vazio">
          <IconeDuo nome={semCarro ? "car" : "eye"} tamanho={44} tom="cinza" />
          <h2 className="pn-h2">
            {semCarro ? "Nenhum carro cadastrado" : "Ainda ninguém se interessou"}
          </h2>
          {semCarro && (
            <Link href="/app/cadastrar-veiculo" className="vs-vazio-botao">
              <IconeDuo nome="plus" tamanho={20} tom="fav" />
              Cadastrar veículo
            </Link>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="vs">
      <div className="vs-carros" role="group" aria-label="Filtrar por negociador">
        <button
          type="button"
          className="vs-pilula"
          aria-pressed={negociadorId === null}
          onClick={() => setNegociadorId(null)}
        >
          Todos
          <span className="vs-conta">{data.totalLeads}</span>
        </button>
        {negociadores.map((n) => (
          <button
            key={n.id}
            type="button"
            className="vs-pilula com-foto"
            aria-pressed={negociadorId === n.id}
            aria-label={`${n.name}: ${n.total} interessados`}
            onClick={() => setNegociadorId(negociadorId === n.id ? null : n.id)}
          >
            <span className="vs-pilula-foto vs-pilula-iniciais" aria-hidden="true">
              {iniciais(n.name)}
            </span>
            <span className="vs-pilula-nome">{n.name}</span>
            <span className="vs-conta">{n.total}</span>
          </button>
        ))}
      </div>

      {/* no celular as colunas viram abas */}
      <div className="vs-abas" role="tablist" aria-label="Temperatura">
        {TEMPS.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={aba === t}
            aria-controls={`vs-col-${t}`}
            className="vs-aba"
            onClick={() => setAba(t)}
          >
            {TEMP_ROTULO[t].varios}
            <span className="vs-conta">{colunas[t].length}</span>
          </button>
        ))}
      </div>

      <div className="vs-colunas">
        {TEMPS.map((t) => (
          <section
            key={t}
            id={`vs-col-${t}`}
            className={`vs-col vs-col-${t}${aba === t ? " ativa" : ""}`}
            aria-labelledby={`vs-col-${t}-titulo`}
          >
            <div className="vs-col-cab">
              <span className="vs-col-bola" aria-hidden="true" />
              <h2 id={`vs-col-${t}-titulo`} className="vs-col-titulo">
                {TEMP_ROTULO[t].varios}
              </h2>
              <span className="vs-conta">{colunas[t].length}</span>
            </div>
            {colunas[t].length > 0 ? (
              colunas[t].map(({ lead, carro }) => (
                <CartaoInteressado
                  key={`${carro.vehicleId}-${lead.id}`}
                  lead={lead}
                  carro={carro}
                />
              ))
            ) : (
              <p className="vs-col-vazia">Ninguém aqui ainda</p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
