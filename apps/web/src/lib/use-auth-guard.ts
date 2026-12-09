/**
 * useAuthGuard
 *
 * Hook que protege rotas autenticadas no client. Redireciona pra /login
 * se não houver sessão válida, com ?next= do lugar onde a pessoa estava
 * (ex.: o carro de um link compartilhado) pra voltar pra ele depois de entrar.
 *
 * IMPORTANTE: complementa, não substitui, a proteção do backend.
 * O server SEMPRE valida JWT (Regra 5, 7). Isso aqui é só UX.
 */
"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { tokenStorage } from "./api";
import { comVolta } from "./destino-seguro";
import { useSession } from "./use-session";

/** /login com a volta pro lugar atual do painel (só caminho interno: comVolta confere). */
function loginComVolta(): string {
  return comVolta("/login", window.location.pathname + window.location.search);
}

export function useAuthGuard(): { ready: boolean; isAuthenticated: boolean } {
  const router = useRouter();
  const { user, isAuthenticated, isLoading } = useSession();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const hasToken = !!tokenStorage.get();
    if (!hasToken) {
      router.replace(loginComVolta());
      return;
    }
    if (!isLoading && !isAuthenticated) {
      router.replace(loginComVolta());
    }
  }, [router, isAuthenticated, isLoading]);

  return {
    ready: !isLoading && isAuthenticated,
    isAuthenticated: !!user,
  };
}
