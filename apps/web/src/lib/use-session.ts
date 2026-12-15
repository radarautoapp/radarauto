/**
 * useSession
 *
 * Hook que sincroniza estado de auth no boot do app.
 * Lê o token guardado e valida via GET /auth/me.
 * Atualiza store ou limpa se inválido.
 *
 * Server state via TanStack Query — refetcha em foco da janela (Regra 24).
 *
 * `falhou`: não deu pra conferir (sem internet, API fora). Não é "não entrou": o login guardado fica e o painel
 * mostra "Sem conexão" com Tentar de novo (antes mandava pro login — 15/12/2026).
 */
"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import { ApiClientError, tokenStorage, UNIDADE_TROCADA_EVENT } from "@/lib/api";
import { esquecerSaida } from "@/lib/saida";
import { authApi } from "@/lib/auth-api";
import { useAuthStore } from "@/stores/auth.store";

const demorou = (erro: unknown): boolean =>
  erro instanceof ApiClientError && erro.code === "TIMEOUT";
const recusada = (erro: unknown): boolean => erro instanceof ApiClientError && erro.status === 401;

export function useSession() {
  const { user: storedUser, setSession, clearSession, markHydrated, isHydrated } = useAuthStore();

  const query = useQuery({
    queryKey: ["auth", "me"],
    queryFn: () => authApi.me(),
    enabled: typeof window !== "undefined" && !!tokenStorage.get(),
    // tropeço de rede: tenta mais duas vezes; sessão recusada ou API sem responder, não adianta insistir
    retry: (vezes, erro) => vezes < 2 && !recusada(erro) && !demorou(erro),
    retryDelay: (vezes) => 600 * (vezes + 1),
    refetchOnWindowFocus: true,
    staleTime: 60_000,
  });

  useEffect(() => {
    if (!isHydrated) markHydrated();
  }, [isHydrated, markHydrated]);

  useEffect(() => {
    if (query.data) {
      // A sessão mudou de unidade em outra aba: esta continua na de antes (e o x-unidade também). Trocar por baixo
      // mandava o carro começado na loja A pra loja B assim que a pessoa voltasse pra esta aba (15/12/2026).
      const daTela = useAuthStore.getState().user;
      const nova = query.data.user;
      if (daTela && daTela.id === nova.id && (daTela.storeId ?? null) !== (nova.storeId ?? null)) {
        window.dispatchEvent(new CustomEvent(UNIDADE_TROCADA_EVENT));
        return;
      }
      setSession(query.data.user, query.data.session.id);
      esquecerSaida();
    } else if (query.isError && recusada(query.error)) {
      tokenStorage.clear();
      clearSession();
    }
  }, [query.data, query.isError, query.error, setSession, clearSession]);

  // Usa o resultado da query assim que ele chega, no MESMO render (nao espera
  // o proximo ciclo, quando o efeito acima ainda vai popular o Zustand).
  // Sem isso, existe uma janela onde isLoading ja virou false mas o Zustand
  // ainda esta vazio -> useAuthGuard interpreta como "nao autenticado" e
  // redireciona pro login indevidamente (ex: apos reload completo vindo do
  // link de compartilhamento /v/[id], mesmo com sessao valida).
  const effectiveUser = query.data?.user ?? storedUser;

  return {
    user: effectiveUser,
    isAuthenticated: !!effectiveUser,
    isLoading: query.isLoading && !!tokenStorage.get(),
    falhou: query.isError && !effectiveUser && !recusada(query.error),
    tentarDeNovo: () => void query.refetch(),
  };
}
