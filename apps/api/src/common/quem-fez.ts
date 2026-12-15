/**
 * quemFez — quem pediu e de onde, pro registro de auditoria (AuditLog) das ações do admin.
 *
 * Contexto: controllers que mudam conta ou loja de outra pessoa. O correlationId é o mesmo dos logs do pedido
 *   (CorrelationIdMiddleware).
 * Regras importantes: o IP vem do x-forwarded-for (na Vercel o pedido chega por uma ponte interna).
 */
import type { Request } from "express";

export interface QuemFez {
  id: string;
  correlationId: string;
  ip: string | null;
  userAgent: string | null;
}

export function quemFez(user: { id: string }, req: Request & { correlationId?: string }): QuemFez {
  const encaminhado = req.headers["x-forwarded-for"];
  const primeiro = Array.isArray(encaminhado) ? encaminhado[0] : encaminhado?.split(",")[0];
  return {
    id: user.id,
    correlationId: req.correlationId ?? "",
    ip: primeiro?.trim() || req.ip || null,
    userAgent: req.get("user-agent") ?? null,
  };
}
