/**
 * TarefasController — as tarefas automáticas da API chamadas de fora.
 *
 * Propósito: na Vercel não há processo de pé pra rodar @Cron; a agenda do Supabase (pg_cron +
 *   pg_net, ver prisma/supabase-agenda.sql) chama estas rotas no horário:
 *   - POST /api/v1/interno/tarefas/anuncios-vencidos — a cada 10 min (pausa anúncio vencido);
 *   - POST /api/v1/interno/tarefas/testes-vencidos — a cada hora (encerra o teste grátis vencido).
 * Regras importantes: rota sem login, mas só roda com o cabeçalho x-cron-secret igual a
 *   CRON_SECRET (comparação de tempo constante). Sem CRON_SECRET configurado (ou curto demais), a
 *   rota recusa com 503 e avisa no log — nunca roda sem a chave.
 */
import { timingSafeEqual } from "crypto";

import {
  Controller,
  Headers,
  HttpCode,
  Logger,
  Post,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

import { Public } from "../../common/decorators/public.decorator";
import { SubscriptionExpiryService } from "../auth/subscription-expiry.service";
import { ListingExpiryService } from "../vehicles/listing-expiry.service";

/** Tamanho mínimo da chave das tarefas (a mesma régua do JWT_SECRET). */
export const CRON_SECRET_MIN = 32;

type Resultado = { ok: true; tarefa: string; alterados: number };

@Public()
@Controller("interno/tarefas")
export class TarefasController {
  private readonly logger = new Logger(TarefasController.name);

  constructor(
    private readonly config: ConfigService,
    private readonly anuncios: ListingExpiryService,
    private readonly testes: SubscriptionExpiryService,
  ) {}

  @Post("anuncios-vencidos")
  @HttpCode(200)
  async anunciosVencidos(@Headers("x-cron-secret") segredo?: string): Promise<Resultado> {
    this.confere(segredo);
    const alterados = await this.anuncios.expireListings();
    return { ok: true, tarefa: "anuncios-vencidos", alterados };
  }

  @Post("testes-vencidos")
  @HttpCode(200)
  async testesVencidos(@Headers("x-cron-secret") segredo?: string): Promise<Resultado> {
    this.confere(segredo);
    const alterados = await this.testes.expireTrials();
    return { ok: true, tarefa: "testes-vencidos", alterados };
  }

  private confere(recebido: string | undefined): void {
    const esperado = this.config.get<string>("CRON_SECRET");
    if (!esperado || esperado.length < CRON_SECRET_MIN) {
      this.logger.error({ msg: "tarefas.cron_secret_ausente" });
      throw new ServiceUnavailableException({
        code: "CRON_SECRET_AUSENTE",
        message: `A chave das tarefas (CRON_SECRET, ${CRON_SECRET_MIN}+ caracteres) não está configurada.`,
      });
    }
    const a = Buffer.from(recebido ?? "");
    const b = Buffer.from(esperado);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new UnauthorizedException({
        code: "TAREFA_NAO_AUTORIZADA",
        message: "Chave da tarefa inválida.",
      });
    }
  }
}
