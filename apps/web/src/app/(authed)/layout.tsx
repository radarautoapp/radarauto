/**
 * (authed) layout
 *
 * Shell de rotas autenticadas: a moldura do painel da Flashcar (PainelShell) — menu de ícones no
 * computador; topo + barra de baixo no celular.
 * Bloqueia acesso se não houver sessão válida (Regra 10). Loja só vende: loja nas telas de compra e
 * loja inativa nas de venda voltam pro início do papel (nav-config: destinoSeNaoPode).
 *
 * O título de cada página vem do inferPageMeta (pelo menu e pelas sub-rotas). O Radar desenha o
 * próprio topo (busca e sino), então ali a moldura não põe cabeçalho.
 */
"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { LogOut } from "lucide-react";

import { ConfirmModal } from "@radar/ui";

import { PainelShell } from "@/features/flashcar/painel/PainelShell";

import { authApi } from "@/lib/auth-api";
import { storesApi } from "@/lib/stores-api";
import {
  destinoSeNaoPode,
  initialsFromName,
  navForRole,
  ROLE_META,
  SUB_ROUTES,
} from "@/lib/nav-config";
import { useAuthGuard } from "@/lib/use-auth-guard";
import { useAuthExpired } from "@/lib/use-auth-expired";
import { useAuthStore } from "@/stores/auth.store";

/** Páginas que desenham o próprio topo (título + botões), no desenho da Flashcar. */
const PAGINAS_COM_TOPO_PROPRIO = [
  "/app/catalogo",
  "/app/meus-veiculos",
  "/app/cadastrar-veiculo",
  "/app/admin/dashboard",
  "/app/admin/lojistas",
  "/app/admin/revendedores",
  "/app/admin/carros",
];
const temTopoProprio = (pathname: string): boolean =>
  PAGINAS_COM_TOPO_PROPRIO.includes(pathname) || pathname.startsWith("/app/catalogo/");

export default function AuthedLayout({
  children,
}: {
  children: React.ReactNode;
}): JSX.Element | null {
  useAuthExpired();

  const { ready, isAuthenticated } = useAuthGuard();
  const user = useAuthStore((s) => s.user);
  const clearSession = useAuthStore((s) => s.clearSession);
  const router = useRouter();
  const pathname = usePathname();
  const [editId, setEditId] = useState<string | null>(null);
  useEffect(() => {
    setEditId(new URLSearchParams(window.location.search).get("id"));
  }, [pathname]);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [store, setStore] = useState<{
    name: string;
    logoUrl: string | null;
    sellingStatus: "NONE" | "PENDING" | "APPROVED" | null;
  } | null>(null);

  // Lojista e funcionário exibem o nome/logo da loja no rodapé da sidebar, e
  // usam o sellingStatus dela pra decidir o menu (ver navForRole).
  const hasStore =
    !!user?.storeId &&
    (user.role === "lojista" || user.role === "gestor" || user.role === "funcionario");
  useEffect(() => {
    if (!hasStore) {
      setStore(null);
      return;
    }
    let active = true;
    storesApi
      .getMine()
      .then((res) => {
        if (active)
          setStore({
            name: res.store.name,
            logoUrl: res.store.logoUrl ?? null,
            sellingStatus: res.store.sellingStatus ?? null,
          });
      })
      .catch(() => {
        if (active) setStore(null);
      });
    return () => {
      active = false;
    };
  }, [hasStore]);

  const navItems = useMemo(
    () => (user ? navForRole(user.role, store?.sellingStatus ?? undefined) : []),
    [user, store?.sellingStatus],
  );

  // Loja só vende (09/12/2026): loja nas telas de compra (Radar, Favoritos, Compras — inclusive o
  // link compartilhado de um carro) e loja inativa nas telas de venda voltam pro início do papel.
  // A API barra de verdade (STORE_DOES_NOT_BUY); isto só evita a tela de erro.
  useEffect(() => {
    if (!user || !pathname) return;
    const destino = destinoSeNaoPode(pathname, user.role, store?.sellingStatus);
    if (destino && destino !== pathname) router.replace(destino);
  }, [user, pathname, store?.sellingStatus, router]);

  const activeId = useMemo(() => {
    if (!pathname) return undefined;
    const match = navItems.find((n) => pathname === n.href || pathname.startsWith(`${n.href}/`));
    if (match) return match.id;
    // sub-rota: herda o destaque do item-pai
    const sub = SUB_ROUTES.find(
      (r) => pathname === r.prefix || pathname.startsWith(`${r.prefix}/`),
    );
    return sub?.parentId;
  }, [pathname, navItems]);

  if (!ready || !isAuthenticated || !user) {
    return (
      <main
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "var(--bg)",
        }}
      >
        <div className="muted">Carregando...</div>
      </main>
    );
  }

  const roleMeta = ROLE_META[user.role];
  const displayName = store ? store.name : user.name;
  const sidebarUser = {
    name: displayName,
    initials: initialsFromName(displayName),
    roleLabel: roleMeta.label,
    roleIcon: roleMeta.icon,
    imageUrl: store?.logoUrl ?? null,
  };

  const doLogout = async (): Promise<void> => {
    try {
      await authApi.logout();
    } finally {
      clearSession();
      router.replace("/login");
    }
  };

  const pageMeta = inferPageMeta(pathname, navItems, editId);

  return (
    <>
      <ConfirmModal
        open={logoutOpen}
        title="Sair da conta?"
        description="Você precisará fazer login novamente para acessar."
        confirmLabel="Sair"
        cancelLabel="Cancelar"
        variant="danger"
        icon={LogOut}
        onConfirm={() => {
          setLogoutOpen(false);
          void doLogout();
        }}
        onCancel={() => setLogoutOpen(false)}
      />
      <PainelShell
        itens={navItems}
        ativo={activeId}
        conta={{
          nome: sidebarUser.name,
          iniciais: sidebarUser.initials,
          papel: sidebarUser.roleLabel,
          imagem: sidebarUser.imageUrl,
        }}
        titulo={pageMeta.title}
        semCabecalho={!!pathname && temTopoProprio(pathname)}
        linkLoja={navItems.some((n) => n.id === "settings") ? "/app/configuracao" : undefined}
        onSair={() => setLogoutOpen(true)}
      >
        {children}
      </PainelShell>
    </>
  );
}

function inferPageMeta(
  pathname: string | null,
  items: ReturnType<typeof navForRole>,
  editId?: string | null,
): { title: string } {
  if (!pathname) return { title: "Flashcar" };
  if (pathname === "/app") return { title: "Início" };
  // Cadastrar/editar veículo: a mesma rota muda o título conforme o ?id=.
  if (pathname.startsWith("/app/cadastrar-veiculo")) {
    return { title: editId ? "Editar veículo" : "Cadastrar veículo" };
  }
  // 1. Match EXATO de um item do menu (ex: /app/catalogo = listagem "Catálogo").
  const exact = items.find((n) => pathname === n.href);
  if (exact) return { title: exact.label };
  // 2. Sub-rotas (ex: /app/catalogo/{id} = "Detalhes do Veículo").
  const sub = SUB_ROUTES.find((r) => pathname === r.prefix || pathname.startsWith(`${r.prefix}/`));
  if (sub) return { title: sub.title };
  // 3. Fallback: item do menu por prefixo.
  const match = items.find((n) => pathname.startsWith(`${n.href}/`));
  if (match) return { title: match.label };
  return { title: "Flashcar" };
}
