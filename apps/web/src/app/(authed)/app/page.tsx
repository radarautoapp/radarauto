/**
 * /app — redirect por role.
 *
 * Não tem mais "Início". Quando user entra em /app, vai pro início do papel (nav-config:
 * inicioDoPapel): admin → Painel; revendedor → Radar (só ele compra); lojista e funcionário → Meus
 * veículos (loja só vende). Se a loja estiver inativa, os dois vão pro aviso de loja inativa
 * (o lojista ainda tem a Loja no menu).
 *
 * O AuthedLayout já garante sessão válida; aqui só lemos o store.
 */
"use client";

export const dynamic = "force-dynamic";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { inicioDoPapel } from "@/lib/nav-config";
import { useAuthStore } from "@/stores/auth.store";

export default function AppRedirectPage(): JSX.Element {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    if (!user) return;
    router.replace(inicioDoPapel(user.role));
  }, [user, router]);

  // enquanto vai pro início do papel: o título e um bloco em cinza (o "carregando" do design novo)
  return (
    <div className="pn-esqueleto" aria-busy="true" aria-label="Carregando">
      <span className="pn-esqueleto-titulo" />
      <span className="pn-esqueleto-bloco" />
    </div>
  );
}
