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
import { semBase } from "./base";
import { comVolta } from "./destino-seguro";
import { saiuDeProposito } from "./saida";
import { useSession } from "./use-session";

/** /login com a volta pro lugar atual do painel (só caminho interno: comVolta confere). */
export function loginComVolta(): string {
  return comVolta("/login", semBase(window.location.pathname) + window.location.search);
}

export function useAuthGuard(): {
  ready: boolean;
  isAuthenticated: boolean;
  /** Não deu pra conferir a sessão (sem internet ou API fora). */
  falhou: boolean;
  tentarDeNovo: () => void;
} {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, falhou, tentarDeNovo } = useSession();

  useEffect(() => {
    // saiu de propósito: quem leva pro login é o Sair, sem a volta pra esta tela
    if (typeof window === "undefined" || saiuDeProposito()) return;
    const hasToken = !!tokenStorage.get();
    if (!hasToken) {
      router.replace(loginComVolta());
      return;
    }
    if (!isLoading && !isAuthenticated && !falhou) {
      router.replace(loginComVolta());
    }
  }, [router, isAuthenticated, isLoading, falhou]);

  return {
    ready: !isLoading && isAuthenticated,
    isAuthenticated: !!user,
    falhou,
    tentarDeNovo,
  };
}
