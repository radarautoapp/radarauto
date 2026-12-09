/**
 * Auth DTOs
 *
 * Cadastro público exige verificação dupla (email + phone) + CPF.
 */
import type { User } from "../domain/user.js";

export interface RegisterRevendedorRequest {
  name: string;
  email: string;
  phone: string;
  cpf: string;
  password: string;
  emailVerificationToken: string;
  phoneVerificationToken?: string;
  /** Aceite dos termos de uso e da política de privacidade (a API exige true e grava a data). */
  acceptTerms: true;
}

/** Lojista só se cadastra pelo convite do admin: o e-mail da conta vem do convite (`inviteToken`). */
export interface RegisterLojistaRequest {
  name: string;
  phone: string;
  cpf: string;
  password: string;
  cnpj: string;
  inviteToken: string;
  phoneVerificationToken?: string;
  /** Aceite dos termos de uso e da política de privacidade (a API exige true e grava a data). */
  acceptTerms: true;
}

export interface LoginRequest {
  email: string;
  password: string;
  deviceLabel?: string;
}

export interface AuthResponse {
  token: string;
  refreshToken: string;
  expiresAt: string;
  user: User;
  sessionId: string;
}

export interface MeResponse {
  user: User;
  session: {
    id: string;
    expiresAt: string;
  };
}

export interface CheckEmailRequest {
  email: string;
}

export interface CheckCpfRequest {
  cpf: string;
}

export interface AvailabilityResponse {
  available: boolean;
}
