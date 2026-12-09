/**
 * BarraCelular
 *
 * Propósito: a barra de baixo do painel no celular. Cabem 5 lugares: com mais itens (o dono de
 *   uma loja que vende tem 7), os 4 primeiros ficam na barra e o resto vai pro "Mais".
 * Contexto: usada pelo PainelShell; só aparece abaixo de 900px (painel.css).
 * Regras importantes: só navegação; quem decide os itens de cada papel é o nav-config
 *   (navForRole). Na barra vai o nome curto do item; no "Mais" cabe o nome inteiro.
 * A11y: links reais com aria-current; o "Mais" é um botão com aria-expanded que fecha com Esc,
 *   clique fora ou ao escolher um item.
 */
"use client";

import Link from "next/link";
import { useId } from "react";

import type { NavConfigItem } from "@/lib/nav-config";

import { IconeDuo } from "./IconeDuo";
import { usePopAberto } from "./usePopAberto";
import { FolhaOuBalao } from "./FolhaOuBalao";

const LUGARES = 5;

interface BarraCelularProps {
  itens: NavConfigItem[];
  ativo?: string;
}

export function BarraCelular({ itens, ativo }: BarraCelularProps): JSX.Element {
  const { aberto, setAberto, raiz } = usePopAberto();
  const idLista = useId();
  const cabe = itens.length <= LUGARES;
  const naBarra = cabe ? itens : itens.slice(0, LUGARES - 1);
  const noMais = cabe ? [] : itens.slice(LUGARES - 1);
  const maisAtivo = noMais.some((item) => item.id === ativo);

  return (
    <nav aria-label="Painel" className="pn-barra">
      {naBarra.map((item) => {
        const on = item.id === ativo;
        return (
          <Link
            key={item.id}
            href={item.href}
            className={`pn-barra-item${on ? " on" : ""}`}
            aria-current={on ? "page" : undefined}
          >
            <span className="pn-barra-ic">
              <IconeDuo nome={item.icone} tamanho={22} tom={on ? "amarelo" : "cinza"} />
            </span>
            {item.curto ?? item.label}
          </Link>
        );
      })}
      {noMais.length > 0 && (
        <div ref={raiz} className="pn-barra-mais">
          <button
            type="button"
            className={`pn-barra-item${maisAtivo ? " on" : ""}`}
            aria-expanded={aberto}
            aria-controls={aberto ? idLista : undefined}
            onClick={() => setAberto((v) => !v)}
          >
            <span className="pn-barra-ic">
              <IconeDuo nome="grid" tamanho={22} tom={maisAtivo ? "amarelo" : "cinza"} />
            </span>
            Mais
          </button>
          <FolhaOuBalao
            aberto={aberto}
            onFechar={() => setAberto(false)}
            titulo="Mais"
            classeBalao="pn-pop pn-pop-mais"
            id={idLista}
            raiz={raiz}
          >
            <>
              {noMais.map((item) => {
                const on = item.id === ativo;
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    className={`pn-pop-item${on ? " on" : ""}`}
                    aria-current={on ? "page" : undefined}
                    onClick={() => setAberto(false)}
                  >
                    <IconeDuo nome={item.icone} tamanho={20} tom={on ? "amarelo" : "claro"} />
                    {item.label}
                  </Link>
                );
              })}
            </>
          </FolhaOuBalao>
        </div>
      )}
    </nav>
  );
}
