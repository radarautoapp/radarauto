/**
 * LastSeenInterceptor
 *
 * Atualiza Session.lastSeenAt nas requests autenticadas, no máximo uma vez por minuto por sessão
 * (controle em memória: se a cópia da API reinicia, perde o controle e grava de novo — OK).
 *
 * A gravação é ESPERADA antes de seguir pro handler (09/12/2026). Antes era solta (fire-and-forget):
 * na Vercel a cópia da API congela assim que responde, a gravação ficava presa no meio segurando a
 * única ligação com o banco (DATABASE_URL com connection_limit=1) e todo pedido seguinte esperava
 * 10 s e caía — quem estava logado foi deslogado e o login dava "Algo deu errado do nosso lado".
 * Regra: na API, nada de gravação no banco sem await.
 * Falha na gravação (sessão apagada/revogada) não derruba a request: o guard já validou a sessão.
 */
import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from "@nestjs/common";
import { from, Observable, switchMap } from "rxjs";

import { PrismaService } from "../../prisma/prisma.service";

const THROTTLE_MS = 60_000;

@Injectable()
export class LastSeenInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LastSeenInterceptor.name);
  private readonly lastUpdated = new Map<string, number>();

  constructor(private readonly prisma: PrismaService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<{ user?: { sessionId?: string } }>();
    const sessionId = req.user?.sessionId;
    if (!sessionId || !this.vezDeGravar(sessionId)) return next.handle();
    return from(this.touch(sessionId)).pipe(switchMap(() => next.handle()));
  }

  /** true quando faz mais de um minuto (ou nunca) que esta cópia gravou o lastSeenAt da sessão. */
  private vezDeGravar(sessionId: string): boolean {
    const last = this.lastUpdated.get(sessionId);
    const now = Date.now();
    if (last && now - last < THROTTLE_MS) return false;
    this.lastUpdated.set(sessionId, now);
    return true;
  }

  private async touch(sessionId: string): Promise<void> {
    try {
      await this.prisma.session.update({
        where: { id: sessionId },
        data: { lastSeenAt: new Date() },
      });
    } catch (err: unknown) {
      // sessão apagada/revogada → ignora (a próxima request cai em 401)
      this.logger.debug({
        msg: "session.lastSeen.update.failed",
        sessionId,
        error: err instanceof Error ? err.message : "unknown",
      });
    }
  }
}
