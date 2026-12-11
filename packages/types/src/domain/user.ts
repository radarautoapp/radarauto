/**
 * User domain types
 *
 * Tipos de usuário compartilhados api↔web.
 * Roles definem permissões (Regra 10), plan define paywall (Regra 8).
 */

/** gestor (11/12/2026): tudo o que o dono da loja faz, menos as configurações da Loja. */
export type UserRole = "lojista" | "funcionario" | "gestor" | "revendedor" | "admin";

export type Plan = "free" | "premium";

export type SubscriptionCycle = "monthly" | "quarterly" | "yearly";

export type SubscriptionStatus = "active" | "cancelled" | "past_due" | "trialing";

export interface User {
  id: string;
  email: string;
  name: string;
  phone: string;
  cpf: string | null;
  role: UserRole;
  plan: Plan;
  subscriptionStatus: SubscriptionStatus | null;
  subscriptionCycle: SubscriptionCycle | null;
  subscriptionExpiresAt: string | null;
  storeId: string | null;
  createdAt: string;
  updatedAt: string;
}
