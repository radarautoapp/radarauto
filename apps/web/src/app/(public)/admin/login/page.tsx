/**
 * /admin/login page
 *
 * Login exclusivo para administradores da plataforma (nao e para lojistas/revendedores - esses
 * usam /login). Mesmo backend de autenticacao; so a porta de entrada e dedicada. Bloqueia (e
 * desloga na hora) quem nao for role "admin".
 *
 * Visual: a mesma moldura do login da loja (AuthFlashcar, "Login · 1 · Vitrine vermelha"), com o
 * título "Entrar no admin" e sem o link de cadastro. A lógica é a de antes.
 * A11y: <label> ligado a cada campo, botão real do olhinho com aria-label, erro com role="alert".
 */
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { AuthFlashcar } from "@/features/flashcar/components/AuthFlashcar";
import { tokenStorage } from "@/lib/api";
import { authApi } from "@/lib/auth-api";
import { toFriendlyError } from "@/lib/error-messages";
import { useAuthStore } from "@/stores/auth.store";

import { Olho } from "../../login/_components/FormLogin";

export default function AdminLoginPage(): JSX.Element {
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

      if (res.user.role !== "admin") {
        // Nao e admin: nao persiste sessao nenhuma nessa porta.
        tokenStorage.clear();
        clearSession();
        setError("Este acesso é exclusivo para administradores.");
        return;
      }

      setSession(res.user, res.sessionId);
      router.push("/app/admin/dashboard");
    } catch (err) {
      setError(toFriendlyError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthFlashcar>
      <form className="fc-form" onSubmit={onSubmit} noValidate>
        <h1 className="fc-titulo">Entrar no admin</h1>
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
              placeholder="voce@flashcar.store"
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
      </form>
    </AuthFlashcar>
  );
}
