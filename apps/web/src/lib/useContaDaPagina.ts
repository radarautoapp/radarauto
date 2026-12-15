/**
 * useContaDaPagina — a página aberta é de uma conta só (15/12/2026).
 *
 * Por quê: (1) o "Voltar" do navegador traz a página da memória do jeito que estava, sem montar de novo: depois do
 *   Sair, quem pegasse o computador apertava Voltar e via o painel de quem saiu; (2) sair (ou entrar com outra conta)
 *   numa aba deixava as outras abas na conta de antes.
 * Regras importantes: compara o dono do login guardado com o dono desta página. A mesma pessoa entrando de novo em
 *   outra aba não perde nada aqui. Usado só na moldura do painel ((authed)/layout).
 */
"use client";

import { useEffect } from "react";

import { useAuthStore } from "@/stores/auth.store";

import { tokenStorage } from "./api";
import { comBase } from "./base";

const contaDaPagina = (): string | null => useAuthStore.getState().user?.id ?? null;

export function useContaDaPagina(): void {
  useEffect(() => {
    const aoVoltar = (e: PageTransitionEvent): void => {
      if (!e.persisted) return;
      const daPagina = contaDaPagina();
      // sem conta na página = ela foi deixada em branco pelo Sair: recarrega também, senão ficaria girando pra sempre
      if (!daPagina || tokenStorage.getUserId() !== daPagina) window.location.reload();
    };
    const outraAba = (e: StorageEvent): void => {
      // e.key null = o armazenamento inteiro foi limpo
      if (e.key !== null && e.key !== tokenStorage.CHAVE_DO_LOGIN) return;
      const daPagina = contaDaPagina();
      const guardada = tokenStorage.getUserId();
      if (!daPagina || guardada === daPagina) return;
      const admin = useAuthStore.getState().user?.role === "admin";
      window.location.assign(comBase(guardada ? "/app" : admin ? "/admin/login" : "/login"));
    };
    window.addEventListener("pageshow", aoVoltar);
    window.addEventListener("storage", outraAba);
    return () => {
      window.removeEventListener("pageshow", aoVoltar);
      window.removeEventListener("storage", outraAba);
    };
  }, []);
}
