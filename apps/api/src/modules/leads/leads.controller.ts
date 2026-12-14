/**
 * LeadsController
 *
 * Recebe eventos de comportamento do interessado (usuário logado) para
 * alimentar o engine de leads. Todos best-effort: falha não bloqueia a UX.
 *
 * POST /leads/:vehicleId/contact  { channel: "whatsapp" | "telegram" }
 * POST /leads/:vehicleId/view
 * POST /leads/:vehicleId/time     { seconds: number }
 * POST /leads/:vehicleId/favorite { value: boolean } — salva/tira dos Favoritos (14/12/2026); a lista
 *   fica em GET /catalog/favoritos. O favorito mora no Lead (favorited), que já somava pontos.
 */
import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";

import type { FavoritarResponse } from "@radar/types";

import { SafeUser } from "../auth/auth.service";

import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { FavoritarDto } from "./dto/favoritar.dto";
import { LeadsService } from "./leads.service";

@Controller("leads")
@UseGuards(JwtAuthGuard)
export class LeadsController {
  constructor(private readonly leads: LeadsService) {}

  @Get()
  async list(@CurrentUser() user: SafeUser) {
    return this.leads.listForStore(user);
  }

  @Post(":vehicleId/contact")
  async contact(
    @CurrentUser() user: SafeUser,
    @Param("vehicleId") vehicleId: string,
    @Body("channel") channel: "whatsapp" | "telegram",
  ): Promise<{ ok: true }> {
    const ch = channel === "telegram" ? "telegram" : "whatsapp";
    await this.leads.track(user, vehicleId, { type: "contact", channel: ch });
    return { ok: true };
  }

  /** Salva (true) ou tira (false) o carro dos Favoritos do comprador. Loja recebe 403 (só vende). */
  @Post(":vehicleId/favorite")
  async favorite(
    @CurrentUser() user: SafeUser,
    @Param("vehicleId") vehicleId: string,
    @Body() dto: FavoritarDto,
  ): Promise<FavoritarResponse> {
    await this.leads.track(user, vehicleId, { type: "favorite", value: dto.value });
    return { favoritado: dto.value };
  }

  // Anti-poluicao de metrica: eventos passivos sao limitados por usuario
  // (o global e 100/min; aqui apertamos). Contato fica no global (intencao real).
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post(":vehicleId/view")
  async view(
    @CurrentUser() user: SafeUser,
    @Param("vehicleId") vehicleId: string,
  ): Promise<{ ok: true }> {
    await this.leads.track(user, vehicleId, { type: "view" });
    return { ok: true };
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post(":vehicleId/time")
  async time(
    @CurrentUser() user: SafeUser,
    @Param("vehicleId") vehicleId: string,
    @Body("seconds") seconds: number,
  ): Promise<{ ok: true }> {
    await this.leads.track(user, vehicleId, {
      type: "time",
      seconds: typeof seconds === "number" ? seconds : 0,
    });
    return { ok: true };
  }
}
