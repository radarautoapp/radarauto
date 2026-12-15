/**
 * Navigation config
 *
 * Define itens de menu por role e pela situação da loja (sellingStatus, que só o admin muda, em
 * Lojistas). Regra de 09/12/2026: LOJA SÓ VENDE e só o REVENDEDOR COMPRA. Revendedor: Radar e
 * Favoritos (Compras saiu do menu em 09/12/2026; /app/compras volta pro Radar). Lojista: Meus veículos, Visualizações, Equipe e Loja; gestor: Meus
 * veículos, Visualizações e Equipe; negociador (funcionário): só Meus veículos — as Visitas saíram em
 * 14/12/2026 ("negociador tá conseguindo ver a aba visitas, não pode"). Loja inativa (o admin deixou Inativo em Lojistas): os dois
 * veem o aviso de loja inativa e o lojista ainda tem a Loja. A API também barra o Radar pra loja
 * (STORE_DOES_NOT_BUY). Planos não vai existir na Flashcar (decisão de 07/12): fora do menu; a rota
 * antiga continua (o "Desbloquear" dos cards trancados ainda leva pra ela).
 *
 * Mantém Single source of truth (Regra 13). O `icone` é o ícone de duas cores do PainelShell e o
 * `curto` é o nome no menu quando o `label` não cabe (o `label` continua sendo o título da
 * página); o `icon` (lucide) fica para o Sidebar antigo do @radar/ui.
 */
import {
  Building2,
  Car,
  Crown,
  Eye,
  Heart,
  LayoutDashboard,
  Radar,
  Settings,
  Tag,
  User as UserIcon,
  Users,
  Wallet,
} from "lucide-react";
import type { ComponentType } from "react";

import type { StoreSellingStatus, UserRole } from "@radar/types";

import type { NomeIcone } from "@/features/flashcar/painel/icones-desenhos";

export interface NavConfigItem {
  id: string;
  label: string;
  icon: ComponentType<{ size?: number; strokeWidth?: number }>;
  icone: NomeIcone;
  /** Nome curto pro menu de ícones e pra barra do celular (o `label` não cabe ali). */
  curto?: string;
  href: string;
}

export const NAV_ITEMS: Record<string, NavConfigItem> = {
  dashboard: {
    id: "dashboard",
    label: "Início",
    icon: LayoutDashboard,
    icone: "grid",
    href: "/app",
  },
  vehicles: { id: "vehicles", label: "Radar", icon: Radar, icone: "radar", href: "/app/catalogo" },
  favorites: {
    id: "favorites",
    label: "Favoritos",
    icon: Heart,
    icone: "heart",
    href: "/app/favoritos",
  },
  purchases: {
    id: "purchases",
    label: "Compras",
    icon: Wallet,
    icone: "money",
    href: "/app/compras",
  },
  mine: {
    id: "mine",
    label: "Meus veículos",
    curto: "Veículos",
    icon: Tag,
    icone: "car",
    href: "/app/meus-veiculos",
  },
  leads: {
    id: "leads",
    label: "Visualizações",
    curto: "Visitas",
    icon: Eye,
    icone: "eye",
    href: "/app/interessados",
  },
  team: { id: "team", label: "Equipe", icon: Users, icone: "users", href: "/app/funcionarios" },
  plans: { id: "plans", label: "Planos", icon: Crown, icone: "crown", href: "/app/planos" },
  settings: {
    id: "settings",
    label: "Loja",
    icon: Settings,
    icone: "loja",
    href: "/app/configuracao",
  },
  adminCars: {
    id: "adminCars",
    label: "Carros",
    icon: Car,
    icone: "car",
    href: "/app/admin/carros",
  },
  adminDashboard: {
    id: "adminDashboard",
    label: "Painel",
    icon: LayoutDashboard,
    icone: "grid",
    href: "/app/admin/dashboard",
  },
  adminStores: {
    id: "adminStores",
    // "Unidades" no lugar de "Lojistas" (11/12/2026, pedido dele); o endereço continua /app/admin/lojistas
    label: "Unidades",
    icon: Building2,
    icone: "loja",
    href: "/app/admin/lojistas",
  },
  adminResellers: {
    id: "adminResellers",
    // "Compradores" no lugar de "Revendedores"/"Revenda" (11/12/2026, pedido dele); o endereço continua
    // /app/admin/revendedores. No menu lateral do computador a palavra usa a letra menor (pn-item-longo).
    label: "Compradores",
    icon: UserIcon,
    icone: "user",
    href: "/app/admin/revendedores",
  },
};

// "plans" (Planos) fica fora dos menus enquanto a cobrança estiver desligada (PAYWALL.ligado = false na API):
// /app/planos volta pro painel. Pra religar, devolver "plans" aqui e no REDUCED_NAV (ver app/(authed)/app/planos/page.tsx).
/** Menu de cada papel com a loja vendendo (APPROVED). Loja só vende; quem compra é o revendedor. */
export const NAV_BY_ROLE: Record<UserRole, string[]> = {
  lojista: ["mine", "leads", "team", "settings"],
  // o negociador não vê as Visitas (14/12/2026); a API também recusa (NOT_ALLOWED)
  funcionario: ["mine"],
  // o gestor (11/12/2026): tudo do dono menos a Loja (configurações)
  gestor: ["mine", "leads", "team"],
  revendedor: ["vehicles", "favorites"],
  admin: ["adminDashboard", "adminCars", "adminStores", "adminResellers"],
};

export const ROLE_META: Record<
  UserRole,
  { label: string; icon: ComponentType<{ size?: number; color?: string }> }
> = {
  lojista: { label: "Lojista", icon: Crown },
  // na tela o funcionário se chama Negociador (11/12/2026)
  funcionario: { label: "Negociador", icon: UserIcon },
  gestor: { label: "Gestor", icon: UserIcon },
  // na tela é Comprador, como no admin
  revendedor: { label: "Comprador", icon: UserIcon },
  admin: { label: "Admin", icon: Crown },
};

/**
 * Sub-rotas: páginas que não estão no menu mas pertencem a um item-pai.
 * Mantêm o destaque do menu no item-pai e definem um título próprio na topbar.
 */
export const SUB_ROUTES: { prefix: string; parentId: string; title: string }[] = [
  { prefix: "/app/cadastrar-veiculo", parentId: "mine", title: "Cadastrar veículo" },
  // a página da loja (Carros da loja) vem antes: o find() pega o primeiro prefixo que bate
  { prefix: "/app/catalogo/loja", parentId: "vehicles", title: "Loja" },
  { prefix: "/app/catalogo", parentId: "vehicles", title: "Carro" },
  // Fora do menu, mas o "Desbloquear" dos cards trancados do Radar ainda leva pra cá.
  { prefix: "/app/planos", parentId: "vehicles", title: "Planos" },
  // Minha conta (11/12/2026): os dados da pessoa, pelo menu do avatar; não acende nenhum item do menu.
  { prefix: "/app/conta", parentId: "conta", title: "Minha conta" },
  // Aviso da loja inativa (fora do menu).
  { prefix: "/app/loja-inativa", parentId: "mine", title: "Loja inativa" },
];

/**
 * Loja inativa (sellingStatus !== APPROVED: o admin deixou Inativo em Lojistas): os carros saem
 * do ar e a loja não vende nem compra. Os dois começam no aviso de loja inativa (/app/loja-inativa);
 * o lojista ainda tem a Loja no menu, o funcionário fica sem menu.
 */
const REDUCED_NAV: Partial<Record<UserRole, string[]>> = {
  lojista: ["settings"],
  funcionario: [],
  gestor: [],
};

const ehLoja = (role: UserRole): boolean =>
  role === "lojista" || role === "gestor" || role === "funcionario";
const lojaInativa = (role: UserRole, sellingStatus?: StoreSellingStatus | null): boolean =>
  ehLoja(role) && !!sellingStatus && sellingStatus !== "APPROVED";

/** Onde cada papel começa (o /app manda pra cá). */
export function inicioDoPapel(role: UserRole, sellingStatus?: StoreSellingStatus | null): string {
  if (role === "admin") return "/app/admin/dashboard";
  if (role === "revendedor") return "/app/catalogo";
  if (lojaInativa(role, sellingStatus)) return "/app/loja-inativa";
  return "/app/meus-veiculos";
}

/** Telas de compra: só do revendedor (e do admin, que confere a vitrine). */
const ROTAS_DE_COMPRA = ["/app/catalogo", "/app/favoritos", "/app/compras"];
/** Telas de venda: só da loja que está vendendo. */
const ROTAS_DE_VENDA = [
  "/app/meus-veiculos",
  "/app/cadastrar-veiculo",
  "/app/interessados",
  "/app/leads",
  "/app/funcionarios",
];
/** As Visitas: só do dono e do gestor (14/12/2026); o negociador volta pro início dele. */
const ROTAS_DAS_VISITAS = ["/app/interessados", "/app/leads"];
const dentro = (pathname: string, rotas: string[]): boolean =>
  rotas.some((r) => pathname === r || pathname.startsWith(`${r}/`));

/**
 * Se o papel não pode ficar na tela, devolve pra onde ir (o início dele); senão null. Comprador nas telas de loja ou
 * do admin (um endereço guardado, ou quem entrou depois de outra conta no mesmo computador) volta pro Radar. Loja nas telas
 * de compra (Radar, inclusive o link compartilhado de um carro) e loja inativa nas telas de venda
 * voltam pro início. Quem decide de verdade é a API — isto só evita a tela de erro.
 * Com loja e sellingStatus ainda carregando (undefined), só a regra de compra vale.
 */
export function destinoSeNaoPode(
  pathname: string,
  role: UserRole,
  sellingStatus?: StoreSellingStatus | null,
): string | null {
  if (role === "revendedor") {
    const deFora = [...ROTAS_DE_VENDA, "/app/loja-inativa", "/app/admin"];
    return dentro(pathname, deFora) ? inicioDoPapel(role) : null;
  }
  if (!ehLoja(role)) return null;
  const inicio = inicioDoPapel(role, sellingStatus);
  // O dono da loja (e o gestor, 11/12/2026) abre o próprio anúncio "como o comprador vê"
  // (/app/catalogo/<id>, 10/12/2026): a API só entrega carro da loja dele. O funcionário não abre (só o
  // dono e o gestor veem o preço de venda).
  if ((role === "lojista" || role === "gestor") && /^\/app\/catalogo\/[^/]+$/.test(pathname))
    return null;
  if (dentro(pathname, ROTAS_DE_COMPRA)) return inicio;
  if (role === "funcionario" && dentro(pathname, ROTAS_DAS_VISITAS)) return inicio;
  if (lojaInativa(role, sellingStatus) && dentro(pathname, ROTAS_DE_VENDA)) return inicio;
  if (!lojaInativa(role, sellingStatus) && sellingStatus && pathname === "/app/loja-inativa")
    return inicio;
  return null;
}

export function navForRole(role: UserRole, sellingStatus?: StoreSellingStatus): NavConfigItem[] {
  const ids = lojaInativa(role, sellingStatus)
    ? (REDUCED_NAV[role] ?? NAV_BY_ROLE[role])
    : NAV_BY_ROLE[role];
  return ids.map((id) => NAV_ITEMS[id]).filter((x): x is NavConfigItem => !!x);
}

export function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "";
  const second = parts[1]?.[0] ?? parts[0]?.[1] ?? "";
  return (first + second).toUpperCase();
}
