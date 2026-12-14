/**
 * lib/auth.ts
 *
 * Wrapper tipado dos endpoints de auth.
 */
import type {
  AuthResponse,
  ConferirCodigoDaSenhaResponse,
  LoginRequest,
  MeResponse,
  NovaUnidadeRequest,
  PedirCodigoDaSenhaResponse,
  RegisterLojistaRequest,
  RegisterRevendedorRequest,
  UnidadesResponse,
  UnidadeTrocadaResponse,
} from "@radar/types";

import { apiFetch, tokenStorage } from "./api";

export const authApi = {
  async checkEmail(email: string): Promise<{ available: boolean }> {
    return apiFetch<{ available: boolean }>("/auth/check-email", {
      method: "POST",
      body: { email },
      skipAuth: true,
    });
  },

  async checkCpf(cpf: string): Promise<{ available: boolean }> {
    return apiFetch<{ available: boolean }>("/auth/check-cpf", {
      method: "POST",
      body: { cpf },
      skipAuth: true,
    });
  },

  async registerRevendedor(input: RegisterRevendedorRequest): Promise<AuthResponse> {
    const data = await apiFetch<AuthResponse>("/auth/register/revendedor", {
      method: "POST",
      body: input,
      skipAuth: true,
    });
    tokenStorage.setSession(data.token, data.refreshToken, data.sessionId);
    return data;
  },

  async registerLojista(input: RegisterLojistaRequest): Promise<AuthResponse> {
    const data = await apiFetch<AuthResponse>("/auth/register/lojista", {
      method: "POST",
      body: input,
      skipAuth: true,
    });
    tokenStorage.setSession(data.token, data.refreshToken, data.sessionId);
    return data;
  },

  async login(input: LoginRequest): Promise<AuthResponse> {
    const data = await apiFetch<AuthResponse>("/auth/login", {
      method: "POST",
      body: input,
      skipAuth: true,
    });
    tokenStorage.setSession(data.token, data.refreshToken, data.sessionId);
    return data;
  },

  /** "Esqueceu a senha?" 1: manda o código pro e-mail (a resposta é a mesma tendo ou não conta). */
  async pedirCodigoDaSenha(email: string): Promise<PedirCodigoDaSenhaResponse> {
    return apiFetch<PedirCodigoDaSenhaResponse>("/auth/senha/codigo", {
      method: "POST",
      body: { email },
      skipAuth: true,
    });
  },

  /** "Esqueceu a senha?" 2: confere o código e devolve o comprovante (15 min, uso único). */
  async conferirCodigoDaSenha(email: string, code: string): Promise<ConferirCodigoDaSenhaResponse> {
    return apiFetch<ConferirCodigoDaSenhaResponse>("/auth/senha/conferir", {
      method: "POST",
      body: { email, code },
      skipAuth: true,
    });
  },

  /** "Esqueceu a senha?" 3: cria a senha nova e já entra (guarda a sessão como o login). */
  async criarSenhaNova(
    resetToken: string,
    password: string,
    deviceLabel?: string,
  ): Promise<AuthResponse> {
    const data = await apiFetch<AuthResponse>("/auth/senha/nova", {
      method: "POST",
      body: { resetToken, password, deviceLabel },
      skipAuth: true,
    });
    tokenStorage.setSession(data.token, data.refreshToken, data.sessionId);
    return data;
  },

  async me(): Promise<MeResponse> {
    return apiFetch<MeResponse>("/auth/me");
  },

  /** As unidades da pessoa, pro seletor do menu da conta (11/12/2026). */
  async unidades(): Promise<UnidadesResponse> {
    return apiFetch<UnidadesResponse>("/auth/unidades");
  },

  /** Troca a unidade deste aparelho (11/12/2026). */
  async trocarUnidade(storeId: string): Promise<UnidadeTrocadaResponse> {
    return apiFetch<UnidadeTrocadaResponse>("/auth/unidade", { method: "POST", body: { storeId } });
  },

  /** Unidade nova pra quem já é dono ou gestor (convite de loja do admin), com a conta logada. */
  async novaUnidade(input: NovaUnidadeRequest): Promise<UnidadeTrocadaResponse> {
    return apiFetch<UnidadeTrocadaResponse>("/auth/register/nova-unidade", {
      method: "POST",
      body: input,
    });
  },

  async logout(): Promise<void> {
    try {
      await apiFetch<void>("/auth/logout", { method: "POST" });
    } finally {
      tokenStorage.clear();
    }
  },

  async logoutAll(): Promise<void> {
    try {
      await apiFetch<{ revoked: number }>("/auth/logout-all", { method: "POST" });
    } finally {
      tokenStorage.clear();
    }
  },
};
