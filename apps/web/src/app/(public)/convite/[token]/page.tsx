/**
 * /convite/[token] — o funcionário aceita o convite da loja e cria a conta.
 *
 * Visual: "Convite do funcionário · A · Vitrine" (quadro, 08/12) — a moldura do login e do cadastro
 * (AuthFlashcar, compacta no celular) com o formulário no branco: o selo "Convite da <loja>", o título
 * "Entre pra equipe da <loja>", o e-mail do convite com cadeado (não muda), nome, senha e repetir a
 * senha. Sem subtítulos.
 *
 * Fluxo (o mesmo de antes): GET /employees/invite/:token → e-mail + loja; POST /employees/invite/:token
 * com nome e senha → conta ativada → /login?activated=1. Convite inválido, vencido ou já usado mostra o
 * erro do backend e o caminho pro login.
 * Quem já tem conta (11/12/2026, gestor em mais de uma unidade): sem nome nem senha — entra com a conta
 * (o login volta pra cá) e toca em "Aceitar convite" (POST /employees/invite/:token/aceitar); o painel
 * abre já na unidade nova.
 * Conta de comprador (14/12/2026, "o comprador vira negociador… ele não pode ser os 2"): o mesmo caminho,
 * com o aviso de que, ao aceitar, a conta vira da equipe e deixa de comprar (contaDeComprador da API).
 * A11y: <label> em cada campo, olhinho com aria-label/aria-pressed, erros com role="alert".
 */
"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import type { InviteInfoResponse } from "@radar/types";

import { AuthFlashcar } from "@/features/flashcar/components/AuthFlashcar";
import { ComContaDoConvite } from "@/features/flashcar/convite/ComContaDoConvite";
import { ConviteOk } from "@/features/flashcar/convite/ConviteOk";
import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";
import { comBase } from "@/lib/base";
import { naoExisteMais, toFriendlyError } from "@/lib/error-messages";
import { employeesApi } from "@/lib/employees-api";

function Olho({ fechado }: { fechado: boolean }): JSX.Element {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M1.8 12C3.9 7.9 7.6 5 12 5s8.1 2.9 10.2 7c-2.1 4.1-5.8 7-10.2 7s-8.1-2.9-10.2-7z"
        fill="#F3A9A6"
      />
      <path d="M8.4 12a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0z" fill="#B32424" />
      {fechado && (
        <path
          d="M3.5 3.5L20.5 20.5"
          fill="none"
          stroke="#B32424"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

export default function ConvitePage(): JSX.Element {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const token = params.token;

  const [info, setInfo] = useState<InviteInfoResponse | null>(null);
  const [loading, setLoading] = useState(true);
  // "acabou" = a API disse que o convite não vale; senão, não deu pra abrir agora (tem Tentar de novo)
  const [loadError, setLoadError] = useState<{ acabou: boolean; mensagem: string } | null>(null);
  const [tentativa, setTentativa] = useState(0);

  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [verSenha, setVerSenha] = useState(false);
  const [verConfirma, setVerConfirma] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [activated, setActivated] = useState(false);
  const [aceito, setAceito] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    (async () => {
      try {
        const res = await employeesApi.getInvite(token);
        if (!cancelled) setInfo(res);
      } catch (err) {
        if (!cancelled)
          setLoadError({ acabou: naoExisteMais(err), mensagem: toFriendlyError(err) });
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, tentativa]);

  const nameOk = name.trim().length >= 2;
  const passwordOk = password.length >= 8;
  const confirmOk = password === confirm;
  const canSave = nameOk && passwordOk && confirmOk && !saving;

  const onSubmit = async (e?: React.FormEvent): Promise<void> => {
    e?.preventDefault();
    if (!canSave) return;
    setSaveError(null);
    setSaving(true);
    try {
      await employeesApi.acceptInvite(token, { name: name.trim(), password });
      setActivated(true);
      setTimeout(() => {
        router.replace("/login?activated=1");
      }, 1800);
    } catch (err) {
      setSaveError(toFriendlyError(err));
      setSaving(false);
    }
  };

  /** Quem já tem conta aceita logado; o painel abre na unidade nova (recarrega inteiro). */
  const aceitarComConta = async (): Promise<void> => {
    setSaveError(null);
    setSaving(true);
    try {
      await employeesApi.aceitarComConta(token);
      setAceito(true);
      setTimeout(() => window.location.assign(comBase("/app")), 1200);
    } catch (err) {
      setSaveError(toFriendlyError(err));
      setSaving(false);
    }
  };

  return (
    <AuthFlashcar compacto>
      {loading ? (
        <div className="fc-form" aria-busy="true">
          <span className="fc-convite-esqueleto" aria-hidden="true" />
        </div>
      ) : loadError && !loadError.acabou ? (
        <div className="fc-form fc-convite-estado">
          <h1 className="fc-titulo">Não deu pra abrir o convite</h1>
          <div className="auth-error" role="alert">
            <span>{loadError.mensagem}</span>
          </div>
          <button
            type="button"
            className="fc-botao lv-brilho"
            onClick={() => setTentativa((n) => n + 1)}
          >
            Tentar de novo
            <span className="lv-brilho-f" aria-hidden="true" />
          </button>
        </div>
      ) : loadError || !info ? (
        <div className="fc-form fc-convite-estado">
          <h1 className="fc-titulo">Esse convite não vale mais</h1>
          <div className="auth-error" role="alert">
            <span>{loadError?.mensagem ?? "Convite inválido ou expirado."}</span>
          </div>
          <Link href="/login" className="fc-botao lv-brilho">
            Ir pro login
            <span className="lv-brilho-f" aria-hidden="true" />
          </Link>
        </div>
      ) : aceito ? (
        <div className="fc-form fc-convite-estado" role="status">
          <ConviteOk />
          <h1 className="fc-titulo">Você entrou na equipe da {info.storeName}!</h1>
        </div>
      ) : info.contaExistente ? (
        <div className="fc-form">
          <span className="fc-convite-chip">
            <IconeDuo nome="loja" tamanho={18} tom="amarelo" />
            Convite da {info.storeName}
          </span>
          <h1 className="fc-titulo">Entre pra equipe da {info.storeName}</h1>
          <div className="fc-campo">
            <label className="fc-rotulo" htmlFor="convite-email">
              E-mail
            </label>
            <div className="fc-caixa fc-caixa-travada">
              <input id="convite-email" type="email" value={info.email} readOnly />
              <span className="fc-cadeado" title="Vem do convite" aria-hidden="true">
                <IconeDuo nome="cadeado" tamanho={20} tom="cinza" />
              </span>
            </div>
          </div>
          {info.contaDeComprador && (
            <p className="fc-aviso-conta">
              Ao aceitar, sua conta de comprador vira conta de{" "}
              {info.papel === "gestor" ? "gestor" : "negociador"} da {info.storeName} e deixa de
              comprar pelo app.
            </p>
          )}
          {saveError && (
            <div key={saveError} className="auth-error" role="alert">
              <span>{saveError}</span>
            </div>
          )}
          <ComContaDoConvite
            email={info.email}
            volta={`/convite/${token}`}
            rotuloEntrar="Entrar e aceitar"
          >
            <button
              type="button"
              className="fc-botao lv-brilho"
              onClick={() => void aceitarComConta()}
              disabled={saving}
              aria-busy={saving || undefined}
            >
              {saving ? "Aceitando…" : "Aceitar convite"}
              <span className="lv-brilho-f" aria-hidden="true" />
            </button>
          </ComContaDoConvite>
        </div>
      ) : activated ? (
        <div className="fc-form fc-convite-estado" role="status">
          <ConviteOk />
          <h1 className="fc-titulo">Conta ativada!</h1>
          <Link href="/login?activated=1" className="fc-botao lv-brilho">
            Entrar agora
            <span className="lv-brilho-f" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <form className="fc-form" onSubmit={(e) => void onSubmit(e)} noValidate>
          <span className="fc-convite-chip">
            <IconeDuo nome="loja" tamanho={18} tom="amarelo" />
            Convite da {info.storeName}
          </span>
          <h1 className="fc-titulo">Entre pra equipe da {info.storeName}</h1>

          <div className="fc-campo">
            <label className="fc-rotulo" htmlFor="convite-email">
              E-mail
            </label>
            <div className="fc-caixa fc-caixa-travada">
              <input id="convite-email" type="email" value={info.email} readOnly />
              <span className="fc-cadeado" title="Vem do convite" aria-hidden="true">
                <IconeDuo nome="cadeado" tamanho={20} tom="cinza" />
              </span>
            </div>
          </div>

          <div className="fc-campo">
            <label className="fc-rotulo" htmlFor="convite-nome">
              Seu nome
            </label>
            <div className="fc-caixa">
              <input
                id="convite-nome"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={saving}
                placeholder="Nome e sobrenome"
                autoComplete="name"
                autoFocus
                required
              />
            </div>
          </div>

          <div className="fc-campo">
            <label className="fc-rotulo" htmlFor="convite-senha">
              Crie uma senha
            </label>
            <div className="fc-caixa">
              <input
                id="convite-senha"
                type={verSenha ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={saving}
                placeholder="Sua senha nova"
                autoComplete="new-password"
                aria-describedby="convite-senha-dica"
                required
              />
              <button
                type="button"
                className="fc-olho"
                onClick={() => setVerSenha((v) => !v)}
                aria-label={verSenha ? "Esconder senha" : "Mostrar senha"}
                aria-pressed={verSenha}
              >
                <Olho fechado={verSenha} />
              </button>
            </div>
            <span id="convite-senha-dica" className="fc-dica">
              Mínimo 8 caracteres.
            </span>
          </div>

          <div className="fc-campo">
            <label className="fc-rotulo" htmlFor="convite-confirma">
              Repita a senha
            </label>
            <div className={`fc-caixa${confirm.length > 0 && !confirmOk ? " com-erro" : ""}`}>
              <input
                id="convite-confirma"
                type={verConfirma ? "text" : "password"}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                disabled={saving}
                placeholder="Repita a senha"
                autoComplete="new-password"
                aria-invalid={confirm.length > 0 && !confirmOk}
                aria-describedby={
                  confirm.length > 0 && !confirmOk ? "convite-confirma-erro" : undefined
                }
                required
              />
              <button
                type="button"
                className="fc-olho"
                onClick={() => setVerConfirma((v) => !v)}
                aria-label={verConfirma ? "Esconder senha" : "Mostrar senha"}
                aria-pressed={verConfirma}
              >
                <Olho fechado={verConfirma} />
              </button>
            </div>
            {confirm.length > 0 && !confirmOk && (
              <span id="convite-confirma-erro" className="fc-erro-campo">
                As senhas não são iguais.
              </span>
            )}
          </div>

          {saveError && (
            <div key={saveError} className="auth-error" role="alert">
              <span>{saveError}</span>
            </div>
          )}

          <button
            type="submit"
            className="fc-botao lv-brilho"
            disabled={!canSave}
            aria-busy={saving || undefined}
          >
            {saving ? "Ativando…" : "Ativar minha conta"}
            <span className="lv-brilho-f" aria-hidden="true" />
          </button>
          <p className="fc-rodape-form">
            Já tem conta?{" "}
            <Link href="/login" className="fc-link">
              Entrar
            </Link>
          </p>
        </form>
      )}
    </AuthFlashcar>
  );
}
