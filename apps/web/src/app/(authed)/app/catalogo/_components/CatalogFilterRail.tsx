/**
 * CatalogFilterRail — painel lateral de filtros do catálogo.
 *
 * Filtros completos: estado e cidade (primeiro, pedido de 11/12/2026), marca, categoria, preço (R$),
 * ano, km máximo,
 * combustível, cor (swatches), delivery, opcionais e "só oportunidades".
 * Estado e cidade (10/12/2026): a cidade lista só as do estado escolhido; as duas listas vêm de
 * facets.states/citiesByState (sem o filtro de local, pra não sumirem as outras opções).
 * Alimentado pelas facetas vindas do backend. Vira drawer no mobile.
 * Visual (11/12/2026): no design novo — título, Limpar e o X em cima; campos, chaves e pílulas da Flashcar
 *   (estilo no painel.css, `.fc-painel .crail…`); ícones de duas cores no lugar dos do design antigo.
 */
"use client";

import type { CatalogFilters, CatalogResponse } from "@radar/types";

import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";

import { reaisDigitados } from "@/lib/reais";

/** Estado de filtros em string para os inputs (preço/ano/km como texto). */
export interface FilterFormState {
  brand: string;
  category: string;
  state: string;
  city: string;
  fuel: string;
  color: string;
  priceMin: string;
  priceMax: string;
  yearMin: string;
  yearMax: string;
  kmMax: string;
  delivery: boolean;
  opportunitiesOnly: boolean;
  optionals: string[];
}

export const EMPTY_FILTERS: FilterFormState = {
  brand: "",
  category: "",
  state: "",
  city: "",
  fuel: "",
  color: "",
  priceMin: "",
  priceMax: "",
  yearMin: "",
  yearMax: "",
  kmMax: "",
  delivery: false,
  opportunitiesOnly: false,
  optionals: [],
};

/** Converte o estado de formulário (reais como texto) em filtros de API (centavos). */
export function toApiFilters(f: FilterFormState): CatalogFilters {
  const num = (s: string) => {
    const n = Number(s.replace(/\D/g, ""));
    return Number.isFinite(n) && n > 0 ? n : undefined;
  };
  // "250.000,00" é 250 mil: os centavos saem antes (lib/reais)
  const reais = (s: string) => {
    const n = reaisDigitados(s);
    return n === "" || n === 0 ? undefined : n * 100;
  };
  return {
    brand: f.brand || undefined,
    category: f.category || undefined,
    state: f.state || undefined,
    city: f.city || undefined,
    fuel: f.fuel || undefined,
    color: f.color || undefined,
    priceMin: reais(f.priceMin),
    priceMax: reais(f.priceMax),
    yearMin: num(f.yearMin),
    yearMax: num(f.yearMax),
    kmMax: num(f.kmMax),
    delivery: f.delivery || undefined,
    opportunitiesOnly: f.opportunitiesOnly || undefined,
    optionals: f.optionals.length > 0 ? f.optionals : undefined,
  };
}

interface FilterRailProps {
  f: FilterFormState;
  set: <K extends keyof FilterFormState>(key: K, value: FilterFormState[K]) => void;
  reset: () => void;
  facets: CatalogResponse["facets"] | null;
  drawer?: boolean;
  onClose?: () => void;
}

export function CatalogFilterRail({ f, set, reset, facets, drawer, onClose }: FilterRailProps) {
  // cidades do estado escolhido; sem estado, todas as cidades com carro
  const porEstado = facets?.citiesByState ?? {};
  const cidades = f.state
    ? (porEstado[f.state] ?? [])
    : [...new Set(Object.values(porEstado).flat())].sort((a, b) => a.localeCompare(b));
  const toggleOptional = (opt: string) => {
    const has = f.optionals.includes(opt);
    set("optionals", has ? f.optionals.filter((o) => o !== opt) : [...f.optionals, opt]);
  };

  return (
    <aside className={`crail${drawer ? " crail-drawer" : ""}`}>
      <div className="crail-drawer-head">
        <h2 className="crail-drawer-title">Filtros</h2>
        <button type="button" className="crail-clear" onClick={reset}>
          Limpar
        </button>
        {drawer && (
          <button
            type="button"
            className="crail-fechar"
            onClick={onClose}
            aria-label="Fechar filtros"
          >
            <IconeDuo nome="fechar" tamanho={22} tom="tinta" />
          </button>
        )}
      </div>
      <div className="crail-card">
        <div className="crail-group">
          <label className="lbl">Estado</label>
          <select
            className="inp"
            value={f.state}
            onChange={(e) => {
              const uf = e.target.value;
              set("state", uf);
              // a cidade escolhida antes não é desse estado: volta pra "Todas"
              if (uf && f.city && !(facets?.citiesByState?.[uf] ?? []).includes(f.city)) {
                set("city", "");
              }
            }}
          >
            <option value="">Todos</option>
            {(facets?.states ?? []).map((uf) => (
              <option key={uf} value={uf}>
                {uf}
              </option>
            ))}
          </select>
        </div>

        <div className="crail-group">
          <label className="lbl">Cidade</label>
          <select className="inp" value={f.city} onChange={(e) => set("city", e.target.value)}>
            <option value="">Todas</option>
            {cidades.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="crail-group">
          <label className="lbl">Marca</label>
          <select className="inp" value={f.brand} onChange={(e) => set("brand", e.target.value)}>
            <option value="">Todas</option>
            {facets?.brands.map((b) => (
              <option key={b.brand} value={b.brand}>
                {b.brand} ({b.count})
              </option>
            ))}
          </select>
        </div>

        <div className="crail-group">
          <label className="lbl">Categoria</label>
          <select
            className="inp"
            value={f.category}
            onChange={(e) => set("category", e.target.value)}
          >
            <option value="">Todas</option>
            {facets?.categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="crail-group">
          <label className="lbl">Preço (R$)</label>
          <div className="crail-row">
            <input
              className="inp"
              inputMode="numeric"
              placeholder="Mín"
              value={f.priceMin}
              onChange={(e) => set("priceMin", e.target.value)}
            />
            <input
              className="inp"
              inputMode="numeric"
              placeholder="Máx"
              value={f.priceMax}
              onChange={(e) => set("priceMax", e.target.value)}
            />
          </div>
        </div>

        <div className="crail-group">
          <label className="lbl">Ano</label>
          <div className="crail-row">
            <input
              className="inp"
              inputMode="numeric"
              placeholder="De"
              value={f.yearMin}
              onChange={(e) => set("yearMin", e.target.value)}
            />
            <input
              className="inp"
              inputMode="numeric"
              placeholder="Até"
              value={f.yearMax}
              onChange={(e) => set("yearMax", e.target.value)}
            />
          </div>
        </div>

        <div className="crail-group">
          <label className="lbl">KM máximo</label>
          <input
            className="inp"
            inputMode="numeric"
            placeholder="Ex.: 80000"
            value={f.kmMax}
            onChange={(e) => set("kmMax", e.target.value)}
          />
        </div>

        <div className="crail-group">
          <label className="lbl">Combustível</label>
          <select className="inp" value={f.fuel} onChange={(e) => set("fuel", e.target.value)}>
            <option value="">Todos</option>
            {facets?.fuels.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {facets && facets.colors.length > 0 && (
          <div className="crail-group">
            <label className="lbl">Cor</label>
            <div className="crail-colors">
              {facets.colors.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  title={c.name}
                  className={`crail-cchip${f.color === c.name ? " on" : ""}`}
                  style={{ background: c.hex ?? "#cbd5e1" }}
                  onClick={() => set("color", f.color === c.name ? "" : c.name)}
                />
              ))}
            </div>
          </div>
        )}

        <div className="crail-group">
          <div className="crail-toggle-row">
            <div>
              <div className="crail-toggle-title">
                <IconeDuo nome="caminhao" tamanho={22} />
                Com entrega
              </div>
              <div className="crail-toggle-sub">Entrega o veículo</div>
            </div>
            <button
              type="button"
              className={`tg${f.delivery ? " on" : ""}`}
              role="switch"
              aria-checked={f.delivery}
              onClick={() => set("delivery", !f.delivery)}
              aria-label="Só lojas com entrega"
            >
              <span />
            </button>
          </div>
        </div>

        <div className="crail-group">
          <div className="crail-toggle-row">
            <div>
              <div className="crail-toggle-title">
                <IconeDuo nome="fogo" tamanho={22} />
                Só oportunidades
              </div>
              <div className="crail-toggle-sub">20%+ abaixo da FIPE</div>
            </div>
            <button
              type="button"
              className={`tg${f.opportunitiesOnly ? " on" : ""}`}
              role="switch"
              aria-checked={f.opportunitiesOnly}
              onClick={() => set("opportunitiesOnly", !f.opportunitiesOnly)}
              aria-label="Filtrar só oportunidades"
            >
              <span />
            </button>
          </div>
        </div>

        {facets && facets.optionals.length > 0 && (
          <div className="crail-group">
            <label className="lbl">Opcionais</label>
            <div className="crail-optionals">
              {facets.optionals.map((opt) => {
                const on = f.optionals.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    className={`crail-opt${on ? " on" : ""}`}
                    onClick={() => toggleOptional(opt)}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
