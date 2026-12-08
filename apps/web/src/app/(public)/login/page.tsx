/**
 * /login page
 *
 * Visual da Flashcar ("Login · 1 · Vitrine vermelha" do canvas): painel vermelho com a cena da
 * Hilux (AuthFlashcar) e o formulário no branco — e-mail, senha com olhinho, Entrar, "Cadastre
 * sua loja".
 *
 * Sem lógica de negócio aqui — só chama authApi.login (Regras 5, 6). Admin continua barrado
 * (entra por /admin/login) e o aviso de sessão expirada continua igual.
 * A11y: <label> ligado a cada campo, botão real do olhinho com aria-label, erros com role="alert".
 */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { AuthFlashcar } from "@/features/flashcar/components/AuthFlashcar";
import { tokenStorage } from "@/lib/api";
import { toFriendlyError } from "@/lib/error-messages";
import { authApi } from "@/lib/auth-api";
import { useAuthStore } from "@/stores/auth.store";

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

export default function LoginPage(): JSX.Element {
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    setExpired(new URLSearchParams(window.location.search).get("expired") === "1");
  }, []);
  const expiredNotice = expired ? "Sessão expirada. Faça login de novo." : null;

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
        setError("Administradores devem entrar por /admin/login.");
        return;
      }
      setSession(res.user, res.sessionId);
      router.push("/app");
    } catch (err) {
      setError(toFriendlyError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthFlashcar>
      <form className="fc-form" onSubmit={onSubmit} noValidate>
        <h1 className="fc-titulo">Entrar</h1>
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
        {expiredNotice && !error && (
          <div className="auth-error" role="status">
            <span>{expiredNotice}</span>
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
          <Link href="/cadastro" className="fc-link">
            Cadastre sua loja
          </Link>
        </p>
      </form>
    </AuthFlashcar>
  );
}
