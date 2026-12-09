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

import { Skeleton } from "@radar/ui";

import { inicioDoPapel } from "@/lib/nav-config";
import { useAuthStore } from "@/stores/auth.store";

export default function AppRedirectPage(): JSX.Element {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    if (!user) return;
    router.replace(inicioDoPapel(user.role));
  }, [user, router]);

  return (
    <div style={{ padding: 32, maxWidth: 800, margin: "0 auto" }}>
      <Skeleton width="40%" height="28px" style={{ marginBottom: 18 }} />
      <Skeleton width="100%" height="16px" />
      <Skeleton width="90%" height="16px" style={{ marginTop: 8 }} />
    </div>
  );
}
