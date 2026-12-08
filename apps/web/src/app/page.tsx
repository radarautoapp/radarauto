/**
 * Root Page (/)
 *
 * Visitante não-logado → vê a landing da Flashcar (features/flashcar/landing).
 * Logado → redireciona pro /app (catálogo).
 *
 * O gate de auth é client-side (token em sessionStorage). Enquanto verifica,
 * mostra a landing (evita flash pra quem não está logado, que é a maioria).
 */
"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { tokenStorage } from "@/lib/api";

import { FlashcarLanding } from "@/features/flashcar/landing/FlashcarLanding";

export default function RootPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const token = tokenStorage.get();
    if (token) {
      router.replace("/app");
    } else {
      setChecking(false);
    }
  }, [router]);

  // Logado: não renderiza a landing (vai redirecionar). Deslogado: mostra a landing.
  if (checking) return null;
  return <FlashcarLanding />;
}
