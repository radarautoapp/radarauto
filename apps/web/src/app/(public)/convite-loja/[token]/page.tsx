/**
 * /convite-loja/[token] — o lojista convidado pelo admin cadastra a loja.
 *
 * Fluxo: GET /convites-loja/:token → e-mail do convite → o passo a passo de lojista
 * (AssistenteCadastro modo "lojista": CNPJ → Revisão → Nome → CPF → Telefone → Senha, com o e-mail
 * travado). O POST /auth/register/lojista leva o token; a loja já nasce liberada pra vender.
 * Visual: a moldura do login/cadastro (AuthFlashcar) e o selo "Convite da Flashcar", no padrão do
 * convite de funcionário. Convite inválido, usado ou vencido mostra o motivo e o caminho pro login.
 */
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { AuthFlashcar } from "@/features/flashcar/components/AuthFlashcar";
import { convitesLojaApi } from "@/lib/convites-loja-api";
import { toFriendlyError } from "@/lib/error-messages";

import { AssistenteCadastro } from "../../cadastro/_components/AssistenteCadastro";

export default function ConviteLojaPage(): JSX.Element {
  const params = useParams<{ token: string }>();
  const token = params.token;

  const [email, setEmail] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;
    (async () => {
      try {
        const res = await convitesLojaApi.ver(token);
        if (!cancelado) setEmail(res.email);
      } catch (err) {
        if (!cancelado) setErro(toFriendlyError(err));
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [token]);

  if (email) return <AssistenteCadastro modo="lojista" convite={{ token, email }} />;

  return (
    <AuthFlashcar compacto>
      {erro ? (
        <div className="fc-form fc-convite-estado">
          <h1 className="fc-titulo">Esse convite não vale mais</h1>
          <div className="auth-error" role="alert">
            <span>{erro}</span>
          </div>
          <Link href="/login" className="fc-botao lv-brilho">
            Ir pro login
            <span className="lv-brilho-f" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="fc-form" aria-busy="true">
          <span className="fc-convite-esqueleto" aria-hidden="true" />
        </div>
      )}
    </AuthFlashcar>
  );
}
