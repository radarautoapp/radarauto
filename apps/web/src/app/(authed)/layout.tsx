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

import { useQuery } from "@tanstack/react-query";

import { PaginaErro, SetaErro } from "@/features/flashcar/components/PaginaErro";
import { openSans } from "@/features/flashcar/fonte";
import { JanelaConfirmar } from "@/features/flashcar/painel/JanelaConfirmar";
import { PainelShell } from "@/features/flashcar/painel/PainelShell";

import { tokenStorage } from "@/lib/api";
import { authApi } from "@/lib/auth-api";
import { comBase } from "@/lib/base";
import { marcarSaida } from "@/lib/saida";
import { CHAVE_DA_LOJA, storesApi } from "@/lib/stores-api";
import {
  destinoSeNaoPode,
  initialsFromName,
  navForRole,
  ROLE_META,
  SUB_ROUTES,
} from "@/lib/nav-config";
import { useAuthGuard } from "@/lib/use-auth-guard";
import { useAuthExpired } from "@/lib/use-auth-expired";
import { useContaDaPagina } from "@/lib/useContaDaPagina";
import { useUnidadeTrocada } from "@/lib/useUnidadeTrocada";
import { useVersaoNova } from "@/lib/useVersaoNova";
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
  useVersaoNova(); // depois de publicar, o painel aberto se atualiza quando a pessoa volta (15/12/2026)
  useUnidadeTrocada(); // trocou de loja em outra aba: esta se atualiza (15/12/2026)
  useContaDaPagina(); // saiu, ou entrou outra conta: esta página não mostra mais a de antes (15/12/2026)

  const { ready, isAuthenticated, falhou, tentarDeNovo } = useAuthGuard();
  const user = useAuthStore((s) => s.user);
  const clearSession = useAuthStore((s) => s.clearSession);
  const router = useRouter();
  const pathname = usePathname();
  const [editId, setEditId] = useState<string | null>(null);
  useEffect(() => {
    setEditId(new URLSearchParams(window.location.search).get("id"));
  }, [pathname]);
  const [logoutOpen, setLogoutOpen] = useState(false);

  // A loja da moldura: o dono e o gestor veem o nome e a logo dela no menu, e a situação decide o menu de todos da
  // equipe (loja inativa: só o aviso; navForRole). O negociador continua com o nome dele. Quem muda o nome ou a logo
  // na Loja atualiza isto com CHAVE_DA_LOJA.
  const hasStore =
    !!user?.storeId &&
    (user.role === "lojista" || user.role === "gestor" || user.role === "funcionario");
  const { data: lojaDaMoldura } = useQuery({
    queryKey: [...CHAVE_DA_LOJA, user?.storeId],
    queryFn: () => storesApi.resumo(),
    enabled: hasStore,
    staleTime: 60_000,
  });
  const store = hasStore ? (lojaDaMoldura?.store ?? null) : null;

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

  // sem internet ou API fora ao abrir: avisa e deixa tentar de novo (antes ia pro login, como se tivesse saído)
  if (falhou) {
    return (
      <PaginaErro marca="Ops!" titulo="Sem conexão. Confira sua internet">
        <button type="button" className="fc-erro-botao" onClick={tentarDeNovo}>
          Tentar de novo
          <SetaErro />
        </button>
      </PaginaErro>
    );
  }

  if (!ready || !isAuthenticated || !user) {
    return (
      // o "carregando" do design novo (11/12/2026: era o texto do design antigo)
      <main className={`fc-tema fc-carregando ${openSans.variable}`} aria-busy="true">
        <span className="fc-giro fc-giro-grande" role="status" aria-label="Carregando" />
      </main>
    );
  }

  const roleMeta = ROLE_META[user.role];
  const lojaNoMenu = user.role === "funcionario" ? null : store;
  const displayName = lojaNoMenu ? lojaNoMenu.name : user.name;
  const sidebarUser = {
    name: displayName,
    initials: initialsFromName(displayName),
    roleLabel: roleMeta.label,
    roleIcon: roleMeta.icon,
    imageUrl: lojaNoMenu?.logoUrl ?? null,
  };

  // Sai e abre o login do zero (página nova): nada da conta que saiu fica na memória, e o login não leva a volta pra
  // esta tela — quem entra em seguida, com outro papel, caía nela (15/12/2026). O admin volta pro login dele.
  const doLogout = async (): Promise<void> => {
    marcarSaida();
    const login = user.role === "admin" ? "/admin/login" : "/login";
    // avisa a API e espera no máximo 4 s: com a internet ruim, sair não pode ficar esperando
    await Promise.race([
      authApi.logout().catch(() => undefined),
      new Promise((pronto) => setTimeout(pronto, 4000)),
    ]);
    tokenStorage.clear();
    clearSession(); // a tela sai em branco: é ela que o navegador guarda pro "Voltar"
    window.location.assign(comBase(login));
  };

  const pageMeta = inferPageMeta(pathname, navItems, editId);

  return (
    <>
      <JanelaConfirmar
        aberta={logoutOpen}
        titulo="Sair da conta?"
        texto="Pra voltar, é só entrar de novo com o seu e-mail e a senha."
        rotuloConfirmar="Sair"
        onConfirmar={() => {
          setLogoutOpen(false);
          void doLogout();
        }}
        onCancelar={() => setLogoutOpen(false)}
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
        comUnidades={hasStore}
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
