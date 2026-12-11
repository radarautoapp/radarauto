/**
 * RadarOrdem
 *
 * Propósito: a ordem da lista do Radar (relevância, preço, mais recentes) e o jeito de ver
 *   (grade ou lista), no padrão da Flashcar.
 * Contexto: tela /app/catalogo, ao lado do título "Carros no radar".
 * Regras importantes: só apresentação; a página guarda a ordem e a vista e refaz a busca.
 * A11y: menu com itens marcáveis (menuitemradio); fecha com Esc ou clique fora; os botões de
 *   vista dizem qual está ligado (aria-pressed). No celular a ordem abre de baixo (FolhaOuBalao).
 */
"use client";

import type { CatalogSort } from "@radar/types";

import { FolhaOuBalao } from "@/features/flashcar/painel/FolhaOuBalao";
import { usePopAberto } from "@/features/flashcar/painel/usePopAberto";
import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";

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
  const { aberto, setAberto, raiz } = usePopAberto();
  const atual = opcoes.find((o) => o.id === ordem)?.label ?? opcoes[0]?.label;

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
          <IconeDuo nome="setaBaixo" tamanho={18} tom="tinta" />
        </button>
        <FolhaOuBalao
          aberto={aberto}
          onFechar={() => setAberto(false)}
          titulo="Ordenar por"
          classeBalao="rd-ordem-menu"
          raiz={raiz}
        >
          <>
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
          </>
        </FolhaOuBalao>
      </div>
      <div className="rd-vista" role="group" aria-label="Jeito de ver">
        <button
          type="button"
          className={vista === "grid" ? "on" : ""}
          aria-pressed={vista === "grid"}
          aria-label="Ver em grade"
          onClick={() => onVista("grid")}
        >
          <IconeDuo nome="grid" tamanho={20} tom={vista === "grid" ? "preto" : "cinza"} />
        </button>
        <button
          type="button"
          className={vista === "list" ? "on" : ""}
          aria-pressed={vista === "list"}
          aria-label="Ver em lista"
          onClick={() => onVista("list")}
        >
          <IconeDuo nome="lista" tamanho={20} tom={vista === "list" ? "preto" : "cinza"} />
        </button>
      </div>
    </div>
  );
}
