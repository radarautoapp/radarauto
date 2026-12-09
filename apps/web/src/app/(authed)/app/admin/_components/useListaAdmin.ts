/**
 * useListaAdmin
 *
 * Propósito: o estado das listas paginadas do admin (Carros, Lojistas, Revendedores) num lugar só:
 *   página, busca (espera 300 ms depois da última tecla), filtro, os dados, carregando e erro.
 * Contexto: app/(authed)/app/admin/{carros,lojistas,revendedores}. A API devolve de 20 em 20 com a
 *   contagem das pílulas (lib/admin-listas.ts monta a query).
 * Regras importantes: trocar busca ou filtro volta pra página 1 (página, busca e filtro mudam juntos,
 *   num pedido só); resposta atrasada de um pedido antigo é ignorada; só carrega com `ativo` (o admin
 *   já confirmado).
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { ListaAdminQuery, PaginaInfo } from "@radar/types";

import { toFriendlyError } from "@/lib/error-messages";

interface Params {
  page: number;
  q: string;
  filtro: string;
}

export function useListaAdmin<R extends PaginaInfo>(
  buscar: (params: ListaAdminQuery) => Promise<R>,
  opcoes: { filtroInicial: string; ativo: boolean },
) {
  const [params, setParams] = useState<Params>({ page: 1, q: "", filtro: opcoes.filtroInicial });
  const [busca, setBusca] = useState("");
  const [dados, setDados] = useState<R | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const ultimoPedido = useRef(0);

  // A busca só vale 300 ms depois da última tecla; busca nova volta pra página 1.
  useEffect(() => {
    const t = setTimeout(() => {
      const limpa = busca.trim();
      setParams((p) => (p.q === limpa ? p : { ...p, q: limpa, page: 1 }));
    }, 300);
    return () => clearTimeout(t);
  }, [busca]);

  const recarregar = useCallback(async (): Promise<void> => {
    if (!opcoes.ativo) return;
    const pedido = ++ultimoPedido.current;
    setCarregando(true);
    setErro(null);
    try {
      const res = await buscar(params);
      if (pedido === ultimoPedido.current) setDados(res);
    } catch (err) {
      if (pedido === ultimoPedido.current) setErro(toFriendlyError(err));
    } finally {
      if (pedido === ultimoPedido.current) setCarregando(false);
    }
  }, [buscar, params, opcoes.ativo]);

  useEffect(() => {
    void recarregar();
  }, [recarregar]);

  const setFiltro = useCallback((filtro: string): void => {
    setParams((p) => (p.filtro === filtro ? p : { ...p, filtro, page: 1 }));
  }, []);

  const irPara = useCallback((page: number): void => {
    setParams((p) => ({ ...p, page }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return {
    page: params.page,
    filtro: params.filtro,
    buscaValendo: params.q,
    irPara,
    setFiltro,
    busca,
    setBusca,
    dados,
    setDados,
    carregando,
    erro,
    setErro,
    recarregar,
  };
}
