/**
 * StoreInvitesController — rotas do convite de lojista.
 *
 * Admin (RoleGuard + @Roles(admin)):
 *   GET    /stores/admin/invites             convites abertos (inclui os vencidos, pra reenviar)
 *   POST   /stores/admin/invites             { email } → manda o convite (cancela o anterior do mesmo e-mail)
 *   POST   /stores/admin/invites/:id/resend  manda de novo (link novo, mais 7 dias)
 *   DELETE /stores/admin/invites/:id         cancela
 * Público (o link do e-mail):
 *   GET    /convites-loja/:token             e-mail e validade do convite (o token não vai pro log)
 * O cadastro em si é o POST /auth/register/lojista com o inviteToken.
 */
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { UserRole } from "@prisma/client";

import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { Public } from "../../common/decorators/public.decorator";
import { Roles } from "../../common/decorators/roles.decorator";
import { RoleGuard } from "../../common/guards/role.guard";
import { SafeUser } from "../auth/auth.service";
import { ConvidarLojaDto } from "./dto/convidar-loja.dto";
import {
  ConviteLojaPublico,
  ConviteLojaResumo,
  StoreInvitesService,
} from "./store-invites.service";

@Controller()
export class StoreInvitesController {
  constructor(private readonly convites: StoreInvitesService) {}

  /* -------------------------- ADMIN -------------------------- */

  @Get("stores/admin/invites")
  @UseGuards(RoleGuard)
  @Roles(UserRole.admin)
  async listar(): Promise<{ invites: ConviteLojaResumo[] }> {
    return { invites: await this.convites.listarAbertos() };
  }

  @Post("stores/admin/invites")
  @UseGuards(RoleGuard)
  @Roles(UserRole.admin)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async convidar(
    @Body() dto: ConvidarLojaDto,
    @CurrentUser() admin: SafeUser,
  ): Promise<{ invite: ConviteLojaResumo }> {
    return { invite: await this.convites.convidar(dto.email, admin.id) };
  }

  @Post("stores/admin/invites/:id/resend")
  @UseGuards(RoleGuard)
  @Roles(UserRole.admin)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async reenviar(
    @Param("id") id: string,
    @CurrentUser() admin: SafeUser,
  ): Promise<{ invite: ConviteLojaResumo }> {
    return { invite: await this.convites.reenviar(id, admin.id) };
  }

  @Delete("stores/admin/invites/:id")
  @UseGuards(RoleGuard)
  @Roles(UserRole.admin)
  @HttpCode(HttpStatus.NO_CONTENT)
  async cancelar(@Param("id") id: string): Promise<void> {
    await this.convites.cancelar(id);
  }

  /* -------------------------- LINK -------------------------- */

  @Public()
  @Get("convites-loja/:token")
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async ver(@Param("token") token: string): Promise<ConviteLojaPublico> {
    return this.convites.verPorToken(token);
  }
}
