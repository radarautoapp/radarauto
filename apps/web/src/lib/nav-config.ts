/**
 * Navigation config
 *
 * Define itens de menu por role e pela aprovação de venda da loja (sellingStatus, que só o
 * admin liga, em Lojistas). Todo mundo compra: Radar, Favoritos e Compras. Quem vende (loja
 * APPROVED) ganha também Meus veículos (cadastrar carro) e Visualizações; o dono da loja tem Loja
 * e, se vende, Equipe. Planos não vai existir na Flashcar (decisão de 07/12): fora do menu; a rota
 * antiga continua (o "Desbloquear" dos cards trancados ainda leva pra ela).
 *
 * Mantém Single source of truth (Regra 13). O `icone` é o ícone de duas cores do PainelShell e o
 * `curto` é o nome no menu quando o `label` não cabe (o `label` continua sendo o título da
 * página); o `icon` (lucide) fica para o Sidebar antigo do @radar/ui.
 */
import {
  Building2,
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
    href: "/app/leads",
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
  adminDashboard: {
    id: "adminDashboard",
    label: "Painel",
    icon: LayoutDashboard,
    icone: "grid",
    href: "/app/admin/dashboard",
  },
  adminStores: {
    id: "adminStores",
    label: "Lojistas",
    icon: Building2,
    icone: "loja",
    href: "/app/admin/lojistas",
  },
};

// "plans" (Planos) fica fora dos menus enquanto a cobrança estiver desligada (PAYWALL.ligado = false na API):
// /app/planos volta pro painel. Pra religar, devolver "plans" aqui e no REDUCED_NAV (ver app/(authed)/app/planos/page.tsx).
/** Menu de quem pode vender (loja APPROVED) e dos papéis sem loja. */
export const NAV_BY_ROLE: Record<UserRole, string[]> = {
  lojista: ["vehicles", "favorites", "purchases", "mine", "leads", "team", "settings"],
  funcionario: ["vehicles", "favorites", "purchases", "mine", "leads"],
  revendedor: ["vehicles", "favorites", "purchases"],
  admin: ["adminDashboard", "adminStores"],
};

export const ROLE_META: Record<
  UserRole,
  { label: string; icon: ComponentType<{ size?: number; color?: string }> }
> = {
  lojista: { label: "Lojista", icon: Crown },
  funcionario: { label: "Funcionário", icon: UserIcon },
  revendedor: { label: "Revendedor", icon: UserIcon },
  admin: { label: "Admin", icon: Crown },
};

/**
 * Sub-rotas: páginas que não estão no menu mas pertencem a um item-pai.
 * Mantêm o destaque do menu no item-pai e definem um título próprio na topbar.
 */
export const SUB_ROUTES: { prefix: string; parentId: string; title: string }[] = [
  { prefix: "/app/cadastrar-veiculo", parentId: "mine", title: "Cadastrar veículo" },
  { prefix: "/app/catalogo", parentId: "vehicles", title: "Carro" },
  // Fora do menu, mas o "Desbloquear" dos cards trancados do Radar ainda leva pra cá.
  { prefix: "/app/planos", parentId: "vehicles", title: "Planos" },
];

/**
 * Enquanto a loja nao esta aprovada para vender (sellingStatus !== APPROVED),
 * lojista e funcionario navegam com um menu reduzido (sem as telas de venda:
 * Meus veiculos, Visualizacoes, Funcionarios). Aprovacao e feita pelo admin
 * (ver stores.service.setSellingStatus) — nao ha mais autoatendimento.
 */
const REDUCED_NAV: Partial<Record<UserRole, string[]>> = {
  lojista: ["vehicles", "favorites", "purchases", "settings"],
  funcionario: ["vehicles", "favorites", "purchases"],
};

export function navForRole(role: UserRole, sellingStatus?: StoreSellingStatus): NavConfigItem[] {
  const needsApproval =
    (role === "lojista" || role === "funcionario") &&
    !!sellingStatus &&
    sellingStatus !== "APPROVED";
  const ids = needsApproval ? (REDUCED_NAV[role] ?? NAV_BY_ROLE[role]) : NAV_BY_ROLE[role];
  return ids.map((id) => NAV_ITEMS[id]).filter((x): x is NavConfigItem => !!x);
}

export function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "";
  const second = parts[1]?.[0] ?? parts[0]?.[1] ?? "";
  return (first + second).toUpperCase();
}
