/**
 * RadarOrdem
 *
 * Propósito: a ordem da lista do Radar (relevância, preço, mais recentes) e o jeito de ver
 *   (grade ou lista), no padrão da Flashcar.
 * Contexto: tela /app/catalogo, ao lado do título "Carros no radar".
 * Regras importantes: só apresentação; a página guarda a ordem e a vista e refaz a busca.
 * A11y: menu com itens marcáveis (menuitemradio); fecha com Esc ou clique fora; os botões de
 *   vista dizem qual está ligado (aria-pressed).
 */
"use client";

import { ChevronDown, LayoutGrid, List } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import type { CatalogSort } from "@radar/types";

export interface OpcaoOrdem {
  id: CatalogSort;
  label: string;
  hint?: string;
}

interface RadarOrdemProps {
  opcoes: OpcaoOrdem[];
  ordem: CatalogSort;
  onOrdem: (ordem: CatalogSort) => void;
  vista: "grid" | "list";
  onVista: (vista: "grid" | "list") => void;
}

export function RadarOrdem({
  opcoes,
  ordem,
  onOrdem,
  vista,
  onVista,
}: RadarOrdemProps): JSX.Element {
  const [aberto, setAberto] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const atual = opcoes.find((o) => o.id === ordem)?.label ?? opcoes[0]?.label;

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

  return (
    <div className="rd-secao-fim">
      <div ref={raiz} className="pn-pop-raiz">
        <button
          type="button"
          className="rd-ordem"
          aria-haspopup="menu"
          aria-expanded={aberto}
          onClick={() => setAberto((v) => !v)}
        >
          {atual}
          <ChevronDown size={16} strokeWidth={2.8} aria-hidden="true" />
        </button>
        {aberto && (
          <div className="rd-ordem-menu" role="menu" aria-label="Ordem">
            {opcoes.map((o) => (
              <button
                key={o.id}
                type="button"
                role="menuitemradio"
                aria-checked={o.id === ordem}
                className={`rd-ordem-item${o.id === ordem ? " on" : ""}`}
                onClick={() => {
                  onOrdem(o.id);
                  setAberto(false);
                }}
              >
                {o.label}
                {o.hint && <span className="rd-ordem-dica">{o.hint}</span>}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="rd-vista" role="group" aria-label="Jeito de ver">
        <button
          type="button"
          className={vista === "grid" ? "on" : ""}
          aria-pressed={vista === "grid"}
          aria-label="Ver em grade"
          onClick={() => onVista("grid")}
        >
          <LayoutGrid size={17} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={vista === "list" ? "on" : ""}
          aria-pressed={vista === "list"}
          aria-label="Ver em lista"
          onClick={() => onVista("list")}
        >
          <List size={17} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
