/**
 * lib/employees-api.ts
 */
import type {
  AcceptInviteRequest,
  AcceptInviteResponse,
  AcceptWithAccountResponse,
  ChangeEmployeeRoleResponse,
  InviteEmployeeRequest,
  InviteEmployeeResponse,
  InviteInfoResponse,
  PapelDaEquipe,
  ListEmployeesResponse,
  ResendInviteResponse,
} from "@radar/types";

import { apiFetch } from "./api";

export const employeesApi = {
  async list(): Promise<ListEmployeesResponse> {
    return apiFetch<ListEmployeesResponse>("/employees", { method: "GET" });
  },

  async invite(body: InviteEmployeeRequest): Promise<InviteEmployeeResponse> {
    return apiFetch<InviteEmployeeResponse>("/employees/invite", {
      method: "POST",
      body,
    });
  },

  async resend(id: string): Promise<ResendInviteResponse> {
    return apiFetch<ResendInviteResponse>(`/employees/${id}/resend`, {
      method: "POST",
    });
  },

  /** Funcionário ⇄ gestor (só o dono da loja). */
  async changeRole(id: string, role: PapelDaEquipe): Promise<ChangeEmployeeRoleResponse> {
    return apiFetch<ChangeEmployeeRoleResponse>(`/employees/${id}/role`, {
      method: "PATCH",
      body: { role },
    });
  },
  async remove(id: string): Promise<void> {
    await apiFetch(`/employees/${id}`, { method: "DELETE" });
  },

  // Público
  async getInvite(token: string): Promise<InviteInfoResponse> {
    return apiFetch<InviteInfoResponse>(`/employees/invite/${token}`, {
      method: "GET",
      skipAuth: true,
    });
  },

  /** Quem já tem conta aceita o convite pra outra unidade, logado (11/12/2026). */
  async aceitarComConta(token: string): Promise<AcceptWithAccountResponse> {
    return apiFetch<AcceptWithAccountResponse>(`/employees/invite/${token}/aceitar`, {
      method: "POST",
    });
  },
  async acceptInvite(token: string, body: AcceptInviteRequest): Promise<AcceptInviteResponse> {
    return apiFetch<AcceptInviteResponse>(`/employees/invite/${token}`, {
      method: "POST",
      body,
      skipAuth: true,
    });
  },
};
