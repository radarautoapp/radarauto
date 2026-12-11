/**
 * MenuConta
 *
 * Propósito: a bolinha da conta (logo da loja ou iniciais) que abre um menu curto com o nome, o
 *   papel, Minha conta (os seus dados, 11/12/2026), o atalho pra loja e o Sair.
 * Contexto: pé do menu de ícones (computador) e topo do celular, dentro do PainelShell.
 * Regras importantes: o Sair só pede a confirmação (quem desloga é o layout, com o modal de sempre).
 * A11y: botão com aria-expanded; o menu fecha com Esc ou clique fora.
 */
"use client";

import Link from "next/link";

import { IconeDuo } from "./IconeDuo";
import { usePopAberto } from "./usePopAberto";
import { FolhaOuBalao } from "./FolhaOuBalao";

export interface ContaPainel {
  nome: string;
  iniciais: string;
  papel: string;
  imagem: string | null;
}

interface MenuContaProps {
  conta: ContaPainel;
  onSair: () => void;
  linkLoja?: string;
  lado?: "cima" | "baixo";
}

export function MenuConta({
  conta,
  onSair,
  linkLoja,
  lado = "baixo",
}: MenuContaProps): JSX.Element {
  const { aberto, setAberto, raiz } = usePopAberto();

  return (
    <div ref={raiz} className="pn-pop-raiz">
      <button
        type="button"
        className="pn-avatar"
        aria-label={`Conta: ${conta.nome}`}
        aria-expanded={aberto}
        onClick={() => setAberto((v) => !v)}
      >
        {conta.imagem ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={conta.imagem} alt="" />
        ) : (
          conta.iniciais
        )}
      </button>
      <FolhaOuBalao
        aberto={aberto}
        onFechar={() => setAberto(false)}
        titulo="Conta"
        classeBalao={`pn-pop pn-pop-conta pn-pop-${lado}`}
        raiz={raiz}
      >
        <>
          <span className="pn-pop-nome">{conta.nome}</span>
          <span className="pn-pop-papel">{conta.papel}</span>
          {/* os dados da pessoa (nome, WhatsApp, senha, aparelhos) — pra todo mundo (11/12/2026) */}
          <Link
            href="/app/conta"
            role="menuitem"
            className="pn-pop-item"
            onClick={() => setAberto(false)}
          >
            <IconeDuo nome="user" tamanho={20} />
            Minha conta
          </Link>
          {linkLoja && (
            <Link
              href={linkLoja}
              role="menuitem"
              className="pn-pop-item"
              onClick={() => setAberto(false)}
            >
              <IconeDuo nome="loja" tamanho={20} />
              Minha loja
            </Link>
          )}
          <button
            type="button"
            role="menuitem"
            className="pn-pop-item"
            onClick={() => {
              setAberto(false);
              onSair();
            }}
          >
            <IconeDuo nome="sair" tamanho={20} />
            Sair
          </button>
        </>
      </FolhaOuBalao>
    </div>
  );
}
