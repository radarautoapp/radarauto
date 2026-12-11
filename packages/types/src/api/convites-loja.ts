/**
 * Convite de lojista — o admin convida uma loja por e-mail; o lojista se cadastra pelo link.
 * Rotas: GET/POST /stores/admin/invites, POST /stores/admin/invites/:id/resend,
 * DELETE /stores/admin/invites/:id (admin) e GET /convites-loja/:token (público).
 */

/** Convite aberto, como o admin vê em Lojistas. */
export interface ConviteLoja {
  id: string;
  email: string;
  createdAt: string;
  expiresAt: string;
  /** Passou da validade (7 dias): só reenviar ou cancelar. */
  vencido: boolean;
}

export interface ConvitesLojaResponse {
  invites: ConviteLoja[];
}

export interface ConvidarLojaRequest {
  email: string;
}

export interface ConviteLojaResponse {
  invite: ConviteLoja;
}

/** O que a página do link recebe: só o e-mail travado e a validade. */
export interface ConviteLojaPublico {
  email: string;
  expiresAt: string;
  /** O e-mail já tem conta de dono ou gestor (11/12/2026): entra e só manda o CNPJ da unidade nova. */
  contaExistente: boolean;
}
