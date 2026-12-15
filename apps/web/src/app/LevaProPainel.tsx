/**
 * LevaProPainel
 *
 * Propósito: na página inicial, quem já entrou vai direto pro painel (/app); quem não entrou vê a landing.
 * Contexto: embrulha a FlashcarLanding em app/page.tsx. O login fica guardado no navegador, então o servidor não sabe
 *   quem já entrou: ele manda a landing pronta pra todo mundo.
 * Regras importantes: ao abrir o endereço, quem decide é o SCRIPT_DE_ENTRADA, que roda antes de a página aparecer
 *   (sem a landing piscar). O componente cobre quem chega na inicial por um link de dentro do site.
 */
"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useState, type ReactNode } from "react";

import { tokenStorage } from "@/lib/api";

export function LevaProPainel({ children }: { children: ReactNode }): JSX.Element | null {
  const router = useRouter();
  const [entrou, setEntrou] = useState(false);

  useLayoutEffect(() => {
    if (!tokenStorage.get()) return;
    setEntrou(true);
    router.replace("/app");
  }, [router]);

  return entrou ? null : <>{children}</>;
}
