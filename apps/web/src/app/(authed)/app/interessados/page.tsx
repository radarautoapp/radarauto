/**
 * /app/interessados — Visualizações: quem se interessou pelos carros da loja (até 09/12/2026 era
 * /app/leads, que agora leva pra cá; na tela, "lead" se chama "interessado").
 * Só o dono e o gestor (os carros da loja toda); o negociador não abre (14/12/2026: o menu não tem e a
 * API recusa com NOT_ALLOWED; quem digitar o endereço volta pro início, lib/nav-config.ts).
 *
 * Visual: "Visualizações · B · Quentes primeiro" (quadro, 08/12). Três colunas — Quentes, Mornos,
 * Frios — com um cartão por interessado (CartaoInteressado), do mais quente pro mais frio; em cima,
 * as pílulas dos carros filtram as colunas. No celular as colunas viram abas. Sem subtítulos.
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
import { apelidoModelo } from "@/lib/apelido-modelo";
import { toFriendlyError } from "@/lib/error-messages";
import { leadsApi } from "@/lib/leads-api";

import { CartaoInteressado } from "./_components/CartaoInteressado";
import { TEMP_ROTULO, TEMPS, tempOf, type Temp } from "./_components/formato";

interface Cartao {
  lead: LeadItem;
  carro: LeadVehicleGroup;
}

export default function LeadsPage(): JSX.Element {
  const [data, setData] = useState<LeadsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [premiumLocked, setPremiumLocked] = useState(false);
  const [carroId, setCarroId] = useState<string | null>(null);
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

  // Um cartão por interessado em cada carro, já separado por temperatura (mais pontos primeiro).
  const colunas = useMemo(() => {
    const porTemp: Record<Temp, Cartao[]> = { hot: [], warm: [], cold: [] };
    for (const carro of comInteresse) {
      if (carroId && carro.vehicleId !== carroId) continue;
      for (const lead of carro.leads) porTemp[tempOf(lead.score)].push({ lead, carro });
    }
    for (const t of TEMPS) porTemp[t].sort((a, b) => b.lead.points - a.lead.points);
    return porTemp;
  }, [comInteresse, carroId]);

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
      <div className="vs-carros" role="group" aria-label="Filtrar por carro">
        <button
          type="button"
          className="vs-pilula"
          aria-pressed={carroId === null}
          onClick={() => setCarroId(null)}
        >
          Todos os carros
          <span className="vs-conta">{data.totalLeads}</span>
        </button>
        {comInteresse.map((c) => (
          <button
            key={c.vehicleId}
            type="button"
            className="vs-pilula com-foto"
            aria-pressed={carroId === c.vehicleId}
            aria-label={`${c.brand} ${c.model}: ${c.totalLeads} interessados`}
            onClick={() => setCarroId(carroId === c.vehicleId ? null : c.vehicleId)}
          >
            <span className="vs-pilula-foto" aria-hidden="true">
              {c.coverPhoto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.coverPhoto} alt="" />
              ) : (
                <IconeDuo nome="car" tamanho={18} tom="cinza" />
              )}
            </span>
            {apelidoModelo(c.model)}
            <span className="vs-conta">{c.totalLeads}</span>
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
