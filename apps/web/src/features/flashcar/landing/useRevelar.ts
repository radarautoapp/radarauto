/**
 * useRevelar
 *
 * Propósito: liga as entradas animadas da landing da Flashcar — cada bloco com `data-an` ganha a
 *   classe "on" quando aparece na tela (o CSS faz o resto).
 * Contexto: usado só no FlashcarLanding.
 * Regras importantes: à prova de falha. Só esconde os blocos ainda não vistos (classe "mv" na raiz)
 *   depois que o observador está ligado; sem IntersectionObserver ou com "reduzir movimento" a
 *   página aparece inteira e parada.
 * Performance: um observador só; cada bloco é observado uma vez e sai da lista depois de aparecer.
 */
import { useLayoutEffect, type RefObject } from "react";

export function useRevelar(raiz: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const el = raiz.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const alvos = Array.from(el.querySelectorAll<HTMLElement>("[data-an]"));
    if (alvos.length === 0) return;
    const io = new IntersectionObserver(
      (lista) => {
        for (const item of lista) {
          if (item.isIntersecting) {
            item.target.classList.add("on");
            io.unobserve(item.target);
          }
        }
      },
      { threshold: 0.12 },
    );
    alvos.forEach((a) => io.observe(a));
    el.classList.add("mv");
    return () => {
      io.disconnect();
      el.classList.remove("mv");
    };
  }, [raiz]);
}
