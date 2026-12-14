/**
 * Employee DTOs (frontend ↔ backend).
 */

export type EmployeeStatus = "PENDING_ACTIVATION" | "ACTIVE";

/** Quem trabalha na loja (11/12/2026): o funcionário e o gestor. */
export type PapelDaEquipe = "funcionario" | "gestor";

export interface Employee {
  id: string;
  email: string;
  name: string;
  status: EmployeeStatus;
  /** Papel na loja: o dono (só aparece pro gestor), o gestor ou o funcionário (11/12/2026). */
  role: "lojista" | PapelDaEquipe;
  createdAt: string;
  invite?: {
    expiresAt: string;
    usedAt: string | null;
  };
}

export interface ListEmployeesResponse {
  employees: Employee[];
}

export interface InviteEmployeeRequest {
  email: string;
  /** Funcionário (padrão) ou gestor — gestor só o dono convida. */
  role?: PapelDaEquipe;
}

/** Trocar o papel (funcionário ⇄ gestor): só o dono da loja. */
export interface ChangeEmployeeRoleRequest {
  role: PapelDaEquipe;
}

export interface ChangeEmployeeRoleResponse {
  employee: Employee;
}

export interface InviteEmployeeResponse {
  employee: Employee;
}

export interface ResendInviteResponse {
  employee: Employee;
}

// Públicas

export interface InviteInfoResponse {
  email: string;
  storeName: string;
  expiresAt: string;
  /** O papel do convite nesta unidade (11/12/2026). */
  papel: "lojista" | PapelDaEquipe;
  /** A pessoa já tem conta (convite pra outra unidade): entra com ela e aceita, sem criar senha. */
  contaExistente: boolean;
  /** A conta é de comprador: ao aceitar, vira da equipe e deixa de comprar (14/12/2026). */
  contaDeComprador: boolean;
}

export interface AcceptWithAccountResponse {
  storeId: string;
}

export interface AcceptInviteRequest {
  name: string;
  password: string;
  phone?: string;
}

export interface AcceptInviteResponse {
  userId: string;
}
