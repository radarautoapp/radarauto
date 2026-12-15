/**
 * /app/catalogo — o Radar (catálogo do mercado no painel da Flashcar).
 *
 * Lista veículos ACTIVE de TODAS as lojas. Filtros completos (gaveta do botão "Filtrar"), ordenação
 * (relevância/preço/recente), grade ou lista, paginação enumerada (40/página), o radar vermelho
 * com as oportunidades no topo e cards clicáveis que levam ao detalhe (4.6).
 * Visual: desenho aprovado "Painel · A refinado · com o menu do C" (canvas da Flashcar); a lógica
 * de busca, filtros e paginação é a mesma do catálogo antigo.
 */
"use client";

export const dynamic = "force-dynamic";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { CatalogItem, CatalogResponse, CatalogSort } from "@radar/types";

import { BotaoAvisos } from "@/features/flashcar/painel/BotaoAvisos";
import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";
import { ErroDaLista, Vazio } from "@/features/flashcar/painel/Vazio";
import { toFriendlyError } from "@/lib/error-messages";
import { useAuthStore } from "@/stores/auth.store";

import { catalogApi } from "./_lib/catalog-api";
import { comFavorito, ERRO_FAVORITO } from "./_lib/favoritos";
import { CatalogCard } from "./_components/CatalogCard";
import {
  CatalogFilterRail,
  EMPTY_FILTERS,
  toApiFilters,
  type FilterFormState,
} from "./_components/CatalogFilterRail";
import { RadarHero, type FiltroAtivo } from "./_components/RadarHero";
import { RadarOrdem, type OpcaoOrdem } from "./_components/RadarOrdem";

const PAGE_SIZE = 40;

const SORTS: OpcaoOrdem[] = [
  { id: "relevance", label: "Relevância", hint: "Radar Score" },
  { id: "price_asc", label: "Menor preço" },
  { id: "price_desc", label: "Maior preço" },
  { id: "recent", label: "Mais recentes" },
];

export default function CatalogPage() {
  const [filters, setFilters] = useState<FilterFormState>(EMPTY_FILTERS);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<CatalogSort>("relevance");
  const [page, setPage] = useState(1);
  const [view, setView] = useState<"grid" | "list">("grid");

  const [data, setData] = useState<CatalogResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filtros guardados (10/12/2026): o comprador sai do Radar e, quando volta, os filtros, a busca e a
  // ordem continuam como ele deixou. Ficam no aparelho (localStorage), um por conta.
  const userId = useAuthStore((s) => s.user?.id);
  // só o comprador tem Favoritos (pro admin, que confere a vitrine, o coração enchia e não salvava)
  const comprador = useAuthStore((s) => s.user?.role === "revendedor");
  const chaveFiltros = userId ? `flashcar:radar:${userId}` : null;
  const [restaurado, setRestaurado] = useState(false);
  useEffect(() => {
    if (!chaveFiltros || restaurado) return;
    try {
      const salvo = JSON.parse(localStorage.getItem(chaveFiltros) ?? "null") as {
        filters?: Partial<FilterFormState>;
        query?: string;
        sort?: CatalogSort;
      } | null;
      if (salvo?.filters) setFilters({ ...EMPTY_FILTERS, ...salvo.filters });
      if (typeof salvo?.query === "string") setQuery(salvo.query);
      if (salvo?.sort && SORTS.some((o) => o.id === salvo.sort)) setSort(salvo.sort);
    } catch {
      // guardado estragado: começa limpo
    }
    setRestaurado(true);
  }, [chaveFiltros, restaurado]);
  useEffect(() => {
    if (!chaveFiltros || !restaurado) return;
    try {
      localStorage.setItem(chaveFiltros, JSON.stringify({ filters, query, sort }));
    } catch {
      // navegador sem espaço ou em modo privado: segue sem guardar
    }
  }, [chaveFiltros, restaurado, filters, query, sort]);

  const [drawer, setDrawer] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const avisoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setFilter = useCallback(
    <K extends keyof FilterFormState>(key: K, value: FilterFormState[K]) => {
      setFilters((prev) => ({ ...prev, [key]: value }));
      setPage(1);
    },
    [],
  );

  // "Limpar" zera tudo: os filtros, a busca e a ordem. Deixando a busca, a lista continuava vazia e o botão parecia
  // não fazer nada (15/12/2026).
  const resetFilters = useCallback(() => {
    setFilters(EMPTY_FILTERS);
    setQuery("");
    setSort("relevance");
    setPage(1);
  }, []);

  const apiFilters = useMemo(() => toApiFilters(filters), [filters]);

  // só vale a resposta do último pedido: digitando rápido, a de "on" chegava depois da de "onix" e ficava na tela
  const pedido = useRef(0);
  const load = useCallback(async () => {
    const meu = ++pedido.current;
    setLoading(true);
    setError(null);
    try {
      const res = await catalogApi.list({
        ...apiFilters,
        q: query.trim() || undefined,
        sort,
        page,
        pageSize: PAGE_SIZE,
      });
      if (meu === pedido.current) setData(res);
    } catch (err) {
      if (meu === pedido.current) setError(toFriendlyError(err));
    } finally {
      if (meu === pedido.current) setLoading(false);
    }
  }, [apiFilters, query, sort, page]);

  // Debounce leve para busca/filtros não dispararem a cada tecla.
  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  useEffect(
    () => () => {
      if (avisoTimer.current) clearTimeout(avisoTimer.current);
    },
    [],
  );

  const avisar = useCallback((texto: string) => {
    setAviso(texto);
    if (avisoTimer.current) clearTimeout(avisoTimer.current);
    avisoTimer.current = setTimeout(() => setAviso(null), 2600);
  }, []);

  // O coração salva nos Favoritos na hora (14/12/2026); se a API recusar, volta como estava e avisa.
  const alternarFavorito = useCallback(
    async (v: CatalogItem) => {
      const novo = !v.favoritado;
      const marcar = (valor: boolean): void =>
        setData(
          (d) =>
            d && {
              ...d,
              items: comFavorito(d.items, v.id, valor),
              opportunities: comFavorito(d.opportunities, v.id, valor),
            },
        );
      marcar(novo);
      try {
        await catalogApi.favoritar(v.id, novo);
      } catch {
        marcar(!novo);
        avisar(ERRO_FAVORITO);
      }
    },
    [avisar],
  );

  const facets = data?.facets ?? null;
  const opportunities = data?.opportunities ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  const activeChips = useMemo(() => {
    const chips: FiltroAtivo[] = [];
    const add = (key: string, label: string, clear: () => void) =>
      chips.push({ key, label, clear });
    if (filters.brand) add("brand", filters.brand, () => setFilter("brand", ""));
    if (filters.category) add("category", filters.category, () => setFilter("category", ""));
    if (filters.state) add("state", filters.state, () => setFilter("state", ""));
    if (filters.city) add("city", filters.city, () => setFilter("city", ""));
    if (filters.fuel) add("fuel", filters.fuel, () => setFilter("fuel", ""));
    if (filters.color) add("color", filters.color, () => setFilter("color", ""));
    if (filters.priceMin)
      add("priceMin", `≥ R$ ${filters.priceMin}`, () => setFilter("priceMin", ""));
    if (filters.priceMax)
      add("priceMax", `≤ R$ ${filters.priceMax}`, () => setFilter("priceMax", ""));
    if (filters.yearMin) add("yearMin", `${filters.yearMin}+`, () => setFilter("yearMin", ""));
    if (filters.yearMax) add("yearMax", `até ${filters.yearMax}`, () => setFilter("yearMax", ""));
    if (filters.kmMax) add("kmMax", `≤ ${filters.kmMax} km`, () => setFilter("kmMax", ""));
    if (filters.delivery) add("delivery", "Entrega", () => setFilter("delivery", false));
    if (filters.opportunitiesOnly)
      add("opp", "Oportunidades", () => setFilter("opportunitiesOnly", false));
    filters.optionals.forEach((opt) =>
      add(`opt-${opt}`, opt, () =>
        setFilter(
          "optionals",
          filters.optionals.filter((o) => o !== opt),
        ),
      ),
    );
    return chips;
  }, [filters, setFilter]);

  const grade = `rd-grade${view === "list" ? " lista" : ""}`;

  return (
    <div className="rd">
      <div className="rd-cab">
        <div className="rd-cab-txt">
          <h1 className="pn-h1">Radar</h1>
          <button type="button" className="rd-atualizar" onClick={load}>
            <span className={`rd-vivo${loading ? " girando" : ""}`} aria-hidden="true" />
            {loading ? "Atualizando…" : "Atualizado agora"}
          </button>
        </div>
        <label className="rd-busca">
          <IconeDuo nome="search" tamanho={20} />
          <input
            type="search"
            aria-label="Buscar carro"
            placeholder="Buscar marca, modelo ou versão"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <BotaoAvisos className="rd-sino" />
      </div>

      <RadarHero
        total={total}
        carregando={loading && !data}
        oportunidades={opportunities}
        totalBemAbaixo={data?.opportunitiesTotal ?? opportunities.length}
        chips={activeChips}
        onLimpar={resetFilters}
        onAjustar={() => setDrawer(true)}
      />

      <div className="rd-secao">
        <h2 className="pn-h2">Carros no radar</h2>
        <RadarOrdem
          opcoes={SORTS}
          ordem={sort}
          onOrdem={(s) => {
            setSort(s);
            setPage(1);
          }}
          vista={view}
          onVista={setView}
        />
      </div>

      {drawer && (
        <>
          <div className="catalog-drawer-back" onClick={() => setDrawer(false)} />
          <CatalogFilterRail
            f={filters}
            set={setFilter}
            reset={resetFilters}
            facets={facets}
            drawer
            onClose={() => setDrawer(false)}
          />
        </>
      )}

      {loading ? (
        <div className={grade} aria-busy="true">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="pv-card pv-esq" aria-hidden="true">
              <div className="pv-foto" />
              <div className="pv-ficha">
                <span className="pv-esq-linha pv-esq-media" />
                <span className="pv-esq-linha pv-esq-longa" />
                <span className="pv-esq-linha pv-esq-preco" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <ErroDaLista mensagem={error} onTentar={() => void load()} />
      ) : total === 0 ? (
        activeChips.length > 0 || query.trim() ? (
          <Vazio
            icone="search"
            titulo="Nenhum carro com esses filtros"
            acao={{ rotulo: "Limpar filtros", icone: "filtro", onClick: resetFilters }}
          />
        ) : (
          <Vazio icone="radar" titulo="Nenhum carro no ar agora" />
        )
      ) : (
        <>
          <div className={grade}>
            {data?.items.map((v, idx) => (
              <CatalogCard
                key={v.id || `locked-${idx}`}
                v={v}
                list={view === "list"}
                onFavoritar={comprador ? alternarFavorito : undefined}
              />
            ))}
          </div>

          {data?.premium && totalPages > 1 && (
            <Pagination page={page} totalPages={totalPages} onChange={setPage} />
          )}
        </>
      )}

      {aviso && (
        <div className="rd-toast" role="status">
          {aviso}
        </div>
      )}
    </div>
  );
}

/** Paginação enumerada com elipses. */
function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (p: number) => void;
}) {
  const pages = useMemo(() => pageNumbers(page, totalPages), [page, totalPages]);

  const go = (p: number) => {
    if (p < 1 || p > totalPages || p === page) return;
    onChange(p);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <nav className="catalog-pagination" aria-label="Paginação">
      <button
        className="catalog-page-btn"
        onClick={() => go(page - 1)}
        disabled={page === 1}
        aria-label="Página anterior"
      >
        <IconeDuo nome="setaEsquerda" tamanho={20} tom="tinta" />
      </button>
      {pages.map((p, i) =>
        p === "…" ? (
          <span key={`gap-${i}`} className="catalog-page-gap">
            …
          </span>
        ) : (
          <button
            key={p}
            className={`catalog-page-btn${p === page ? " on" : ""}`}
            onClick={() => go(p)}
            aria-current={p === page ? "page" : undefined}
          >
            {p}
          </button>
        ),
      )}
      <button
        className="catalog-page-btn"
        onClick={() => go(page + 1)}
        disabled={page === totalPages}
        aria-label="Próxima página"
      >
        <IconeDuo nome="setaDireita" tamanho={20} tom="tinta" />
      </button>
    </nav>
  );
}

/** Gera a sequência de páginas com elipses (1 … 4 5 6 … 20). */
function pageNumbers(current: number, total: number): (number | "…")[] {
  const out: (number | "…")[] = [];
  const window = 1; // vizinhos de cada lado
  const push = (p: number) => out.push(p);

  for (let p = 1; p <= total; p++) {
    const nearEdge = p === 1 || p === total;
    const nearCurrent = Math.abs(p - current) <= window;
    if (nearEdge || nearCurrent) {
      push(p);
    } else if (out[out.length - 1] !== "…") {
      out.push("…");
    }
  }
  return out;
}
