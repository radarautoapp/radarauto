/**
 * FormLogin
 *
 * Propósito: o formulário de entrar da Flashcar — e-mail, senha com olhinho, Entrar e o link de
 *   criar conta.
 * Contexto: usado no /login e no link compartilhado do carro (/v/[id], "Entre pra ver o anúncio").
 *   Saiu de dentro da página de login pra servir aos dois; a lógica é a mesma de antes.
 * Regras importantes: sem regra de negócio — só chama authApi.login (Regras 5, 6). Admin continua
 *   barrado (entra por /admin/login). Depois de entrar vai pro `destino`, que quem usa já passou
 *   pelo destinoSeguro (só caminho interno do painel).
 * A11y: <label> ligado a cada campo, botão real do olhinho com aria-label, erros com role="alert".
 */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { tokenStorage } from "@/lib/api";
import { authApi } from "@/lib/auth-api";
import { comBase } from "@/lib/base";
import { comVolta } from "@/lib/destino-seguro";
import { toFriendlyError } from "@/lib/error-messages";
import { useAuthStore } from "@/stores/auth.store";

export type FormLoginProps = {
  /** Pra onde vai depois de entrar (já conferido pelo destinoSeguro). */
  destino: string;
  titulo?: string;
  /** Aviso acima do botão (ex.: sessão expirada). */
  aviso?: string | null;
  textoCadastro?: string;
  hrefCadastro?: string;
};

/** O olhinho de mostrar/esconder a senha (também usado no login do admin). */
export function Olho({ fechado }: { fechado: boolean }): JSX.Element {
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

export function FormLogin({
  destino,
  titulo = "Entrar",
  aviso = null,
  textoCadastro = "Criar conta",
  hrefCadastro = "/cadastro",
}: FormLoginProps): JSX.Element {
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);
  const clearSession = useAuthStore((s) => s.clearSession);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [verSenha, setVerSenha] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const deviceLabel = navigator.userAgent.split(" ").slice(-1)[0] ?? "Browser";
      const res = await authApi.login({ email, password, deviceLabel });
      if (res.user.role === "admin") {
        // Admin nao entra por aqui: usa /admin/login (porta dedicada).
        tokenStorage.clear();
        clearSession();
        setError(
          `Conta de administrador entra por ${window.location.host}${comBase("/admin/login")}`,
        );
        return;
      }
      setSession(res.user, res.sessionId);
      router.push(destino);
    } catch (err) {
      setError(toFriendlyError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="fc-form" onSubmit={onSubmit} noValidate>
      <h1 className="fc-titulo">{titulo}</h1>
      <div className="fc-campo">
        <label className="fc-rotulo" htmlFor="email">
          E-mail
        </label>
        <div className="fc-caixa">
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={loading}
            placeholder="voce@sualoja.com.br"
          />
        </div>
      </div>
      <div className="fc-campo">
        <label className="fc-rotulo" htmlFor="password">
          Senha
        </label>
        <div className="fc-caixa">
          <input
            id="password"
            type={verSenha ? "text" : "password"}
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={loading}
            placeholder="Sua senha"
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
      {/* "Esqueceu a senha?" (14/12/2026): leva a volta junto */}
      <Link href={comVolta("/esqueci-senha", destino)} className="fc-link fc-esqueci">
        Esqueceu a senha?
      </Link>
      {aviso && !error && (
        <div className="auth-error" role="status">
          <span>{aviso}</span>
        </div>
      )}
      {error && (
        <div className="auth-error" role="alert">
          <span>{error}</span>
        </div>
      )}
      <button
        type="submit"
        className="fc-botao lv-brilho"
        disabled={!email || !password || loading}
        aria-busy={loading || undefined}
      >
        {loading ? "Entrando…" : "Entrar"}
        <span className="lv-brilho-f" aria-hidden="true" />
      </button>
      <p className="fc-rodape-form">
        Ainda não tem conta?{" "}
        <Link href={hrefCadastro} className="fc-link">
          {textoCadastro}
        </Link>
      </p>
    </form>
  );
}
