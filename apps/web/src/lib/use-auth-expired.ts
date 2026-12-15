/**
 * useAuthExpired
 *
 * Hook que escuta o evento global 'radar:auth-expired' emitido pelo apiFetch
 * quando uma request retorna 401 com code UNAUTHORIZED/SESSION_INVALID.
 *
 * Ação: limpa o store de auth e o que ficou guardado da conta + redireciona pra /login, com a volta pra tela onde a
 * pessoa estava (antes a volta se perdia e quem entrasse em seguida via nome e menu da conta anterior por instantes).
 * Garante 1 disparo só usando flag local (várias requests paralelas não causam múltiplos redirects).
 */
"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import { AUTH_EXPIRED_EVENT, tokenStorage } from "@/lib/api";
import { comBase } from "@/lib/base";
import { saiuDeProposito } from "@/lib/saida";
import { loginComVolta } from "@/lib/use-auth-guard";
import { useAuthStore } from "@/stores/auth.store";

export function useAuthExpired(): void {
  const queryClient = useQueryClient();
  const clearSession = useAuthStore((s) => s.clearSession);
  const firedRef = useRef(false);

  useEffect(() => {
    const handler = (): void => {
      if (firedRef.current || saiuDeProposito()) return;
      firedRef.current = true;
      const login = loginComVolta();
      tokenStorage.clear();
      clearSession();
      queryClient.clear();
      // página nova: a navegação do guarda chegava depois desta e apagava o aviso de sessão expirada
      window.location.replace(comBase(`${login}${login.includes("?") ? "&" : "?"}expired=1`));
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, handler);
    return () => {
      window.removeEventListener(AUTH_EXPIRED_EVENT, handler);
    };
  }, [clearSession, queryClient]);
}
