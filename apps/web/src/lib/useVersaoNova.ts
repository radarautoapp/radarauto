/**
 * useVersaoNova — o painel aberto se atualiza sozinho depois de uma publicação (15/12/2026).
 *
 * Por quê: quem deixa o site aberto no celular continua com o código antigo mesmo depois de publicar. Foi
 *   o caso da mensagem do WhatsApp com a cidade no lugar antigo: o código no ar já estava certo.
 * Como: quando a pessoa volta pro site (volta do WhatsApp, destrava o celular, troca de aba), pergunta a
 *   versão que está no ar (GET /versao); se for outra, recarrega a página.
 * Regras: não recarrega com janela aberta, com texto digitado em algum campo, nem no Cadastrar veículo
 *   (não perder nada); nesses casos, a próxima troca de página já vem nova (o Next faz isso sozinho).
 *   Nunca recarrega duas vezes pra mesma versão (sem laço). Em desenvolvimento ("local"), não faz nada.
 */
import { useEffect } from "react";

import { comBase, semBase } from "./base";

const MINHA_VERSAO = process.env.NEXT_PUBLIC_VERSAO ?? "local";
const CHAVE = "radar:versao-recarregada";
/** No mínimo 1 min entre uma pergunta e outra. */
const INTERVALO_MS = 60_000;

/** Tem algo que se perderia recarregando agora? */
export function temAlgoPreenchido(): boolean {
  if (semBase(window.location.pathname).startsWith("/app/cadastrar-veiculo")) return true;
  if (document.querySelector('[role="dialog"]')) return true;
  const campos = document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
    'textarea, input:not([type]), input[type="text"], input[type="search"], input[type="tel"], input[type="email"], input[type="number"], input[type="password"]',
  );
  return Array.from(campos).some((c) => c.value.trim() !== "");
}

export function useVersaoNova(): void {
  useEffect(() => {
    if (MINHA_VERSAO === "local") return;
    let ultima = 0;

    const conferir = async (): Promise<void> => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - ultima < INTERVALO_MS) return;
      ultima = Date.now();
      try {
        const r = await fetch(comBase("/versao"), { cache: "no-store" });
        if (!r.ok) return;
        const { versao } = (await r.json()) as { versao?: string };
        if (!versao || versao === "local" || versao === MINHA_VERSAO) return;
        if (sessionStorage.getItem(CHAVE) === versao) return;
        if (temAlgoPreenchido()) return;
        sessionStorage.setItem(CHAVE, versao);
        window.location.reload();
      } catch {
        // sem internet ou navegador sem sessionStorage: tenta de novo na próxima volta
      }
    };

    const aoMostrar = (e: PageTransitionEvent): void => {
      if (e.persisted) void conferir();
    };
    const aoVoltar = (): void => void conferir();

    document.addEventListener("visibilitychange", aoVoltar);
    window.addEventListener("focus", aoVoltar);
    window.addEventListener("pageshow", aoMostrar);
    return () => {
      document.removeEventListener("visibilitychange", aoVoltar);
      window.removeEventListener("focus", aoVoltar);
      window.removeEventListener("pageshow", aoMostrar);
    };
  }, []);
}
