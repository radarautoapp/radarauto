/**
 * /convite-loja/[token] — o lojista convidado pelo admin cadastra a loja.
 *
 * Fluxo: GET /convites-loja/:token → e-mail do convite → o passo a passo de lojista
 * (AssistenteCadastro modo "lojista": CNPJ → Revisão → Telefone → Senha, com o e-mail
 * travado). O POST /auth/register/lojista leva o token; a loja já nasce liberada pra vender.
 * Quem já tem conta de dono ou gestor (11/12/2026, várias unidades): não refaz o cadastro — entra com a
 * conta (o login volta pra cá) e manda só o CNPJ da unidade nova (POST /auth/register/nova-unidade); o
 * painel abre já nela, como dono.
 * Visual: a moldura do login/cadastro (AuthFlashcar) e o selo "Convite da Flashcar", no padrão do
 * convite de funcionário. Convite inválido, usado ou vencido mostra o motivo e o caminho pro login.
 */
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import type { ConviteLojaPublico } from "@radar/types";

import { AuthFlashcar } from "@/features/flashcar/components/AuthFlashcar";
import { ComContaDoConvite } from "@/features/flashcar/convite/ComContaDoConvite";
import { ConviteOk } from "@/features/flashcar/convite/ConviteOk";
import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";
import { authApi } from "@/lib/auth-api";
import { comBase } from "@/lib/base";
import { convitesLojaApi } from "@/lib/convites-loja-api";
import { naoExisteMais, toFriendlyError } from "@/lib/error-messages";

import { AssistenteCadastro } from "../../cadastro/_components/AssistenteCadastro";
import { maskCnpj } from "../../cadastro/_components/masks";

export default function ConviteLojaPage(): JSX.Element {
  const params = useParams<{ token: string }>();
  const token = params.token;

  const [convite, setConvite] = useState<ConviteLojaPublico | null>(null);
  // "acabou" = a API disse que o convite não vale; senão, não deu pra abrir agora (tem Tentar de novo)
  const [erro, setErro] = useState<{ acabou: boolean; mensagem: string } | null>(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let cancelado = false;
    setErro(null);
    (async () => {
      try {
        const res = await convitesLojaApi.ver(token);
        if (!cancelado) setConvite(res);
      } catch (err) {
        if (!cancelado) setErro({ acabou: naoExisteMais(err), mensagem: toFriendlyError(err) });
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [token, tentativa]);

  if (convite && !convite.contaExistente) {
    return <AssistenteCadastro modo="lojista" convite={{ token, email: convite.email }} />;
  }

  return (
    <AuthFlashcar compacto>
      {erro ? (
        <div className="fc-form fc-convite-estado">
          <h1 className="fc-titulo">
            {erro.acabou ? "Esse convite não vale mais" : "Não deu pra abrir o convite"}
          </h1>
          <div className="auth-error" role="alert">
            <span>{erro.mensagem}</span>
          </div>
          {erro.acabou ? (
            <Link href="/login" className="fc-botao lv-brilho">
              Ir pro login
              <span className="lv-brilho-f" aria-hidden="true" />
            </Link>
          ) : (
            <button
              type="button"
              className="fc-botao lv-brilho"
              onClick={() => setTentativa((n) => n + 1)}
            >
              Tentar de novo
              <span className="lv-brilho-f" aria-hidden="true" />
            </button>
          )}
        </div>
      ) : convite ? (
        <NovaUnidade token={token} email={convite.email} />
      ) : (
        <div className="fc-form" aria-busy="true">
          <span className="fc-convite-esqueleto" aria-hidden="true" />
        </div>
      )}
    </AuthFlashcar>
  );
}

/** Quem já tem conta: o e-mail travado e, logado com ele, só o CNPJ da unidade nova. */
function NovaUnidade({ token, email }: { token: string; email: string }): JSX.Element {
  const [cnpj, setCnpj] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pronta, setPronta] = useState(false);
  const cnpjOk = cnpj.replace(/\D/g, "").length === 14;

  const cadastrar = async (e?: React.FormEvent): Promise<void> => {
    e?.preventDefault();
    if (!cnpjOk || salvando) return;
    setErro(null);
    setSalvando(true);
    try {
      await authApi.novaUnidade({ inviteToken: token, cnpj });
      setPronta(true);
      // recarrega inteiro já na unidade nova
      setTimeout(() => window.location.assign(comBase("/app")), 1200);
    } catch (err) {
      setErro(toFriendlyError(err));
      setSalvando(false);
    }
  };

  if (pronta) {
    return (
      <div className="fc-form fc-convite-estado" role="status">
        <ConviteOk />
        <h1 className="fc-titulo">Unidade cadastrada!</h1>
      </div>
    );
  }

  return (
    <form className="fc-form" onSubmit={(e) => void cadastrar(e)} noValidate>
      <span className="fc-convite-chip">
        <IconeDuo nome="loja" tamanho={18} tom="amarelo" />
        Convite da Flashcar
      </span>
      <h1 className="fc-titulo">Cadastre a unidade nova</h1>
      <div className="fc-campo">
        <label className="fc-rotulo" htmlFor="nova-unidade-email">
          E-mail
        </label>
        <div className="fc-caixa fc-caixa-travada">
          <input id="nova-unidade-email" type="email" value={email} readOnly />
          <span className="fc-cadeado" title="Vem do convite" aria-hidden="true">
            <IconeDuo nome="cadeado" tamanho={20} tom="cinza" />
          </span>
        </div>
      </div>
      <ComContaDoConvite
        email={email}
        volta={`/convite-loja/${token}`}
        rotuloEntrar="Entrar e cadastrar a unidade"
      >
        <div className="fc-campo">
          <label className="fc-rotulo" htmlFor="nova-unidade-cnpj">
            CNPJ da unidade nova
          </label>
          <div className="fc-caixa">
            <input
              id="nova-unidade-cnpj"
              inputMode="numeric"
              value={cnpj}
              onChange={(e) => setCnpj(maskCnpj(e.target.value))}
              disabled={salvando}
              placeholder="00.000.000/0000-00"
              autoFocus
              required
            />
          </div>
        </div>
        {erro && (
          <div key={erro} className="auth-error" role="alert">
            <span>{erro}</span>
          </div>
        )}
        <button
          type="submit"
          className="fc-botao lv-brilho"
          disabled={!cnpjOk || salvando}
          aria-busy={salvando || undefined}
        >
          {salvando ? "Cadastrando…" : "Cadastrar unidade"}
          <span className="lv-brilho-f" aria-hidden="true" />
        </button>
      </ComContaDoConvite>
    </form>
  );
}
