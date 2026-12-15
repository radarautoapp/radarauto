/**
 * ComContaDoConvite
 *
 * Propósito: o pé do convite pra quem já tem conta (11/12/2026: o gestor e o dono podem estar em mais
 *   de uma unidade). Sem login: o botão de entrar, que volta pra este convite depois do login. Logado
 *   com outro e-mail: o aviso e "Sair e entrar com o e-mail do convite". Logado com o e-mail do convite:
 *   o que o convite pede (children: aceitar, ou o CNPJ da unidade nova).
 * Contexto: /convite/[token] (equipe) e /convite-loja/[token] (unidade nova), quando a API diz
 *   contaExistente.
 * Regras importantes: quem decide é a API (o aceite confere a conta de novo); aqui é só o caminho. O
 *   e-mail não vai na URL do login.
 * A11y: o aviso de outra conta é role="status".
 */
"use client";

import Link from "next/link";
import { useState } from "react";

import { authApi } from "@/lib/auth-api";
import { comBase } from "@/lib/base";
import { useSession } from "@/lib/use-session";

export interface ComContaDoConviteProps {
  /** O e-mail do convite. */
  email: string;
  /** Pra onde o login volta (o próprio convite). */
  volta: string;
  /** O texto do botão de entrar. */
  rotuloEntrar: string;
  children: React.ReactNode;
}

export function ComContaDoConvite({
  email,
  volta,
  rotuloEntrar,
  children,
}: ComContaDoConviteProps): JSX.Element {
  const { user, isLoading } = useSession();
  const [saindo, setSaindo] = useState(false);
  const login = `/login?next=${encodeURIComponent(volta)}`;

  if (isLoading) {
    return (
      <button type="button" className="fc-botao" disabled aria-busy="true">
        Carregando…
      </button>
    );
  }

  if (!user) {
    return (
      <Link href={login} className="fc-botao lv-brilho">
        {rotuloEntrar}
        <span className="lv-brilho-f" aria-hidden="true" />
      </Link>
    );
  }

  if (user.email.trim().toLowerCase() !== email.trim().toLowerCase()) {
    const sairEEntrar = async (): Promise<void> => {
      setSaindo(true);
      try {
        await authApi.logout();
      } catch {
        // as chaves deste aparelho já foram apagadas (o logout limpa mesmo se a API não responder)
      }
      // recarrega inteiro: a sessão some de todo lugar e o login volta pra cá
      window.location.assign(comBase(login));
    };
    return (
      <>
        <p className="fc-aviso-conta" role="status">
          Você entrou como <strong>{user.email}</strong>. Esse convite é do e-mail acima.
        </p>
        <button
          type="button"
          className="fc-botao lv-brilho"
          onClick={() => void sairEEntrar()}
          disabled={saindo}
          aria-busy={saindo || undefined}
        >
          {saindo ? "Saindo…" : "Sair e entrar com o e-mail do convite"}
          <span className="lv-brilho-f" aria-hidden="true" />
        </button>
      </>
    );
  }

  return <>{children}</>;
}
