/**
 * Vazio e ErroDaLista
 *
 * Propósito: a lista vazia e o erro de carregar no design novo (11/12/2026, pedido do Matheus: as telas
 *   ainda tinham o EmptyState do design antigo, com ícone e letra de antes). Vazio = cartão branco com o
 *   ícone de duas cores, o título e, se tiver, o botão vermelho; sem texto embaixo do título (sem
 *   subtítulo). ErroDaLista = o aviso vermelho e o "Tentar de novo".
 * Contexto: Meus veículos, Radar, página do carro e Carros da loja (o mesmo desenho das Visualizações).
 * A11y: o título é um h2; o erro é role="alert".
 */
"use client";

import Link from "next/link";

import { IconeDuo, type NomeIcone } from "./IconeDuo";

/** Ícones só de traço (o detalhe): no botão vermelho vão em branco; os de duas cores, no tom "vermelho". */
const SO_TRACO = new Set<NomeIcone>([
  "plus",
  "check",
  "voltar",
  "setaEsquerda",
  "setaDireita",
  "fechar",
]);

export type AcaoVazio = { rotulo: string; icone?: NomeIcone } & (
  | { href: string; onClick?: never }
  | { onClick: () => void; href?: never }
);

export interface VazioProps {
  icone: NomeIcone;
  titulo: string;
  acao?: AcaoVazio;
}

export function Vazio({ icone, titulo, acao }: VazioProps): JSX.Element {
  const conteudo = acao && (
    <>
      {acao.icone && (
        <IconeDuo
          nome={acao.icone}
          tamanho={20}
          tom={SO_TRACO.has(acao.icone) ? "fav" : "vermelho"}
        />
      )}
      {acao.rotulo}
    </>
  );
  return (
    <section className="pn-vazio">
      <IconeDuo nome={icone} tamanho={44} tom="cinza" />
      <h2 className="pn-h2">{titulo}</h2>
      {acao?.href ? (
        <Link href={acao.href} className="pn-vazio-botao">
          {conteudo}
        </Link>
      ) : acao?.onClick ? (
        <button type="button" className="pn-vazio-botao" onClick={acao.onClick}>
          {conteudo}
        </button>
      ) : null}
    </section>
  );
}

export interface ErroDaListaProps {
  mensagem: string;
  onTentar: () => void;
}

export function ErroDaLista({ mensagem, onTentar }: ErroDaListaProps): JSX.Element {
  return (
    <div className="pn-erro-lista">
      <p className="pn-erro" role="alert">
        <IconeDuo nome="alerta" tamanho={22} tom="claro" />
        {mensagem}
      </p>
      <button type="button" className="pn-de-novo" onClick={onTentar}>
        <IconeDuo nome="recarregar" tamanho={20} tom="cinza" />
        Tentar de novo
      </button>
    </div>
  );
}
