/**
 * usePopAberto
 *
 * Propósito: o abre/fecha dos balões do painel — fecha com Esc ou com clique fora da raiz.
 * Contexto: sino (BotaoAvisos), conta (MenuConta), "Mais" da barra do celular (BarraCelular) e o
 *   "Mais ações" de cada carro em Meus veículos (LinhaVeiculo).
 * Regras importantes: os ouvintes só existem com o balão aberto (não pesa com ele fechado).
 */
"use client";

import { useEffect, useRef, useState } from "react";
import type { Dispatch, RefObject, SetStateAction } from "react";

export interface PopAberto<T extends HTMLElement> {
  aberto: boolean;
  setAberto: Dispatch<SetStateAction<boolean>>;
  raiz: RefObject<T | null>;
}

export function usePopAberto<T extends HTMLElement = HTMLDivElement>(): PopAberto<T> {
  const [aberto, setAberto] = useState(false);
  const raiz = useRef<T>(null);

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent): void => {
      if (raiz.current && !raiz.current.contains(e.target as Node)) setAberto(false);
    };
    const esc = (e: KeyboardEvent): void => {
      if (e.key === "Escape") setAberto(false);
    };
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [aberto]);

  return { aberto, setAberto, raiz };
}
