/**
 * EsqueciSenha
 *
 * Propósito: os três passos do "Esqueceu a senha?" na mesma página (14/12/2026, versão B escolhida pelo
 *   Matheus): o e-mail; o código de 6 números que chega no e-mail (o mesmo OtpStep do cadastro, que manda
 *   o código ao abrir e confere sozinho ao completar); a senha nova, que já entra.
 * Contexto: /esqueci-senha, aberto pelo "Esqueceu a senha?" do login (FormLogin).
 * Regras importantes: quem decide é a API (POST /auth/senha/codigo, /conferir, /nova). Ela não diz se o
 *   e-mail tem conta (sempre "mandamos o código"); o comprovante do código vale 15 min e uma vez só;
 *   trocar a senha derruba as outras sessões. Vale pra todo mundo, inclusive o administrador (15/12/2026).
 * A11y: <label> em cada campo, olhinho com aria-label/aria-pressed, erros com role="alert".
 */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { OtpStep } from "@/app/(public)/cadastro/_components/OtpStep";
import { maskEmail } from "@/app/(public)/cadastro/_components/masks";
import { Olho } from "@/app/(public)/login/_components/FormLogin";
import { authApi } from "@/lib/auth-api";
import { toFriendlyError } from "@/lib/error-messages";
import { useAuthStore } from "@/stores/auth.store";

export interface EsqueciSenhaProps {
  /** Pra onde vai depois de criar a senha (a volta do login). */
  destino: string;
  hrefLogin: string;
}

type Passo = "email" | "codigo" | "senha";

const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function EsqueciSenha({ destino, hrefLogin }: EsqueciSenhaProps): JSX.Element {
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);
  const [passo, setPasso] = useState<Passo>("email");
  const [email, setEmail] = useState("");
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [senha, setSenha] = useState("");
  const [repetir, setRepetir] = useState("");
  const [verSenha, setVerSenha] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const alvo = email.trim().toLowerCase();
  const senhaCurta = senha.length > 0 && senha.length < 8;
  const naoBate = repetir.length > 0 && repetir !== senha;

  async function salvar(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    if (!resetToken || senha.length < 8 || senha !== repetir) return;
    setErro(null);
    setSalvando(true);
    try {
      const deviceLabel = navigator.userAgent.split(" ").slice(-1)[0] ?? "Browser";
      const res = await authApi.criarSenhaNova(resetToken, senha, deviceLabel);
      setSession(res.user, res.sessionId);
      router.push(destino);
    } catch (err) {
      setErro(toFriendlyError(err));
      setSalvando(false);
    }
  }

  const rodape = (
    <p className="fc-rodape-form">
      Lembrou a senha?{" "}
      <Link href={hrefLogin} className="fc-link">
        Entrar
      </Link>
    </p>
  );

  if (passo === "codigo") {
    return (
      <div className="fc-form">
        <OtpStep
          channel="email"
          target={alvo}
          maskedTarget={maskEmail(alvo)}
          icone="mail"
          title="Digite o código"
          tokenAlreadySet={false}
          send={(t) => authApi.pedirCodigoDaSenha(t)}
          confirm={async (t, code) => ({
            verificationToken: (await authApi.conferirCodigoDaSenha(t, code)).resetToken,
          })}
          onVerified={(token) => {
            setResetToken(token);
            setPasso("senha");
          }}
        />
        <p className="fc-rodape-form">
          <button type="button" className="fc-link fc-link-botao" onClick={() => setPasso("email")}>
            Trocar o e-mail
          </button>
        </p>
      </div>
    );
  }

  if (passo === "senha") {
    return (
      <form className="fc-form" onSubmit={(e) => void salvar(e)} noValidate>
        <h1 className="fc-titulo">Crie a senha nova</h1>
        <div className="fc-campo">
          <label className="fc-rotulo" htmlFor="senha-nova">
            Senha nova
          </label>
          <div className="fc-caixa">
            <input
              id="senha-nova"
              type={verSenha ? "text" : "password"}
              autoComplete="new-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              disabled={salvando}
              placeholder="Pelo menos 8 caracteres"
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
        </div>
        <div className="fc-campo">
          <label className="fc-rotulo" htmlFor="senha-repetir">
            Repita a senha
          </label>
          <div className="fc-caixa">
            <input
              id="senha-repetir"
              type={verSenha ? "text" : "password"}
              autoComplete="new-password"
              value={repetir}
              onChange={(e) => setRepetir(e.target.value)}
              disabled={salvando}
              placeholder="A mesma senha"
            />
          </div>
        </div>
        {(senhaCurta || naoBate || erro) && (
          <div className="auth-error" role="alert">
            <span>
              {erro ??
                (senhaCurta
                  ? "A senha precisa ter pelo menos 8 caracteres."
                  : "As senhas não batem.")}
            </span>
          </div>
        )}
        <button
          type="submit"
          className="fc-botao lv-brilho"
          disabled={senha.length < 8 || senha !== repetir || salvando}
          aria-busy={salvando || undefined}
        >
          {salvando ? "Salvando…" : "Salvar e entrar"}
          <span className="lv-brilho-f" aria-hidden="true" />
        </button>
        {rodape}
      </form>
    );
  }

  return (
    <form
      className="fc-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (EMAIL_OK.test(alvo)) setPasso("codigo");
      }}
      noValidate
    >
      <h1 className="fc-titulo">Esqueceu a senha?</h1>
      <div className="fc-campo">
        <label className="fc-rotulo" htmlFor="email-senha">
          E-mail
        </label>
        <div className="fc-caixa">
          <input
            id="email-senha"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="voce@sualoja.com.br"
          />
        </div>
      </div>
      <button type="submit" className="fc-botao lv-brilho" disabled={!EMAIL_OK.test(alvo)}>
        Enviar código
        <span className="lv-brilho-f" aria-hidden="true" />
      </button>
      {rodape}
    </form>
  );
}
