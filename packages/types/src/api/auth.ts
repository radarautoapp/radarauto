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
  /** Opcional desde 14/12/2026 (o site não pede mais): sem ele, a conta leva o nome da loja. */
  name?: string;
  phone: string;
  /** Opcional desde 14/12/2026 (o site não pede mais): sem ele, a conta fica sem CPF. */
  cpf?: string;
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

/** Uma unidade da pessoa, pro seletor do menu da conta (11/12/2026: o gestor e o dono podem ter várias). */
export interface UnidadeDaConta {
  storeId: string;
  nome: string;
  iniciais: string;
  logoUrl: string | null;
  cidade: string;
  uf: string;
  papel: "lojista" | "gestor" | "funcionario";
  /** É a unidade aberta neste aparelho. */
  ativa: boolean;
}

export interface UnidadesResponse {
  unidades: UnidadeDaConta[];
}

/** Trocar a unidade do aparelho / cadastrar unidade nova: a pessoa já como ela está na unidade. */
export interface UnidadeTrocadaResponse {
  user: User;
}

/** Unidade nova pra quem já é dono ou gestor (convite de loja do admin). */
export interface NovaUnidadeRequest {
  inviteToken: string;
  cnpj: string;
}

// "Esqueceu a senha?" (14/12/2026): POST /auth/senha/codigo → /auth/senha/conferir → /auth/senha/nova
// (a última devolve o mesmo que o login: já entra).

export interface PedirCodigoDaSenhaResponse {
  cooldownSeconds: number;
  expiresAt: string;
}

export interface ConferirCodigoDaSenhaResponse {
  /** Comprovante de 15 minutos, de uso único, pra criar a senha nova. */
  resetToken: string;
}
