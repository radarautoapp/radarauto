/**
 * BotaoAvisos
 *
 * Propósito: o sino do painel. Os avisos ainda não existem no sistema, então ele abre um balão
 *   curto dizendo que a função vem em breve (em vez de um botão que não faz nada).
 * Contexto: topo do celular (PainelShell), cabeçalho das páginas e cabeçalho do Radar.
 * A11y: botão real com aria-expanded; o balão fecha com Esc ou clique fora.
 */
"use client";

import { IconeDuo } from "./IconeDuo";
import { usePopAberto } from "./usePopAberto";
import { FolhaOuBalao } from "./FolhaOuBalao";

export function BotaoAvisos({ className = "" }: { className?: string }): JSX.Element {
  const { aberto, setAberto, raiz } = usePopAberto();

  return (
    <div ref={raiz} className={`pn-pop-raiz ${className}`}>
      <button
        type="button"
        className="pn-redondo"
        aria-label="Avisos"
        aria-expanded={aberto}
        onClick={() => setAberto((v) => !v)}
      >
        <IconeDuo nome="sino" tamanho={22} />
      </button>
      <FolhaOuBalao
        aberto={aberto}
        onFechar={() => setAberto(false)}
        titulo="Avisos"
        classeBalao="pn-pop"
        papel="dialog"
        raiz={raiz}
      >
        <>
          <strong className="pn-so-balao">Avisos</strong>
          <span>Isso abre em breve. Aqui vão chegar os carros novos do seu radar.</span>
        </>
      </FolhaOuBalao>
    </div>
  );
}
