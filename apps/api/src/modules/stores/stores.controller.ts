/**
 * StoresController
 *
 *   GET    /stores/me        - busca a loja do user autenticado (só lojista)
 *   PATCH  /stores/me        - atualiza loja (só lojista, partial update)
 *   POST   /stores/me/logo   - upload de logo (multipart, só lojista)
 *   DELETE /stores/me/logo   - remove logo (só lojista)
 *
 *   Só admin (RoleGuard): GET /stores/admin/overview e /all, PATCH /stores/admin/:id/selling-status,
 *   PATCH /stores/admin/:id/owner-email (e-mail de entrada do dono) e POST /stores/admin/:id/delete (exclui a loja).
 *
 * Service garante autorização (role + storeId match).
 */
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { Store } from "@prisma/client";
import { Throttle } from "@nestjs/throttler";

import { UserRole } from "@prisma/client";
import type { Request } from "express";

import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { Roles } from "../../common/decorators/roles.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { RoleGuard } from "../../common/guards/role.guard";
import { quemFez } from "../../common/quem-fez";
import { SafeUser } from "../auth/auth.service";
import { ExcluirLojaDto } from "./dto/excluir-loja.dto";
import { LojistasAdminQueryDto } from "./dto/lojistas-admin-query.dto";
import { UpdateStoreDto } from "./dto/update-store.dto";
import { SetSellingStatusDto } from "./dto/set-selling-status.dto";
import { TrocarEmailDoDonoDto } from "./dto/trocar-email-do-dono.dto";
import { LojasAdminService } from "./lojas-admin.service";
import { StoresService, type FreteDaLojaDto } from "./stores.service";
import { AdicionarFreteDto } from "./dto/adicionar-frete.dto";

@Controller("stores")
@UseGuards(JwtAuthGuard)
export class StoresController {
  constructor(
    private readonly stores: StoresService,
    private readonly lojasAdmin: LojasAdminService,
  ) {}

  @Get("me")
  async getMine(@CurrentUser() user: SafeUser): Promise<{ store: Store }> {
    const store = await this.stores.getMine(user);
    return { store };
  }

  /** Nome, logo e situação da loja pra moldura do painel: a equipe toda lê, inclusive o negociador. */
  @Get("me/resumo")
  async resumoDaMinha(
    @CurrentUser() user: SafeUser,
  ): Promise<{ store: Awaited<ReturnType<StoresService["resumoDaMinha"]>> }> {
    return { store: await this.stores.resumoDaMinha(user) };
  }

  @Patch("me")
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async updateMine(
    @CurrentUser() user: SafeUser,
    @Body() dto: UpdateStoreDto,
  ): Promise<{ store: Store }> {
    const store = await this.stores.updateMine(user, dto);
    return { store };
  }

  /** Freteiros parceiros da loja (10/12/2026): lista (quem é da loja), adiciona e tira (lojista). */
  @Get("me/fretes")
  async listarFretes(@CurrentUser() user: SafeUser): Promise<{ fretes: FreteDaLojaDto[] }> {
    return { fretes: await this.stores.listarFretes(user) };
  }

  @Post("me/fretes")
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async adicionarFrete(
    @CurrentUser() user: SafeUser,
    @Body() dto: AdicionarFreteDto,
  ): Promise<{ fretes: FreteDaLojaDto[] }> {
    return { fretes: await this.stores.adicionarFrete(user, dto) };
  }

  @Delete("me/fretes/:id")
  async removerFrete(
    @CurrentUser() user: SafeUser,
    @Param("id") id: string,
  ): Promise<{ fretes: FreteDaLojaDto[] }> {
    return { fretes: await this.stores.removerFrete(user, id) };
  }

  @Post("me/logo")
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @UseInterceptors(
    FileInterceptor("file", {
      limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB (sharp comprime depois)
    }),
  )
  async uploadLogo(
    @CurrentUser() user: SafeUser,
    @UploadedFile() file: Express.Multer.File,
  ): Promise<{ store: Store }> {
    const store = await this.stores.uploadLogo(user, file);
    return { store };
  }

  @Delete("me/logo")
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async removeLogo(@CurrentUser() user: SafeUser): Promise<{ store: Store }> {
    const store = await this.stores.removeLogo(user);
    return { store };
  }

  /* -------------------------- ADMIN -------------------------- */

  @Get("admin/overview")
  @UseGuards(RoleGuard)
  @Roles(UserRole.admin)
  async getAdminOverview() {
    return this.stores.getAdminOverviewFull();
  }

  @Get("admin/all")
  @UseGuards(RoleGuard)
  @Roles(UserRole.admin)
  async listAllForAdmin(@Query() query: LojistasAdminQueryDto) {
    return this.stores.listAllForAdmin(query);
  }

  @Patch("admin/:id/selling-status")
  @UseGuards(RoleGuard)
  @Roles(UserRole.admin)
  async setSellingStatus(
    @Param("id") id: string,
    @Body() dto: SetSellingStatusDto,
  ): Promise<{ store: Store }> {
    const store = await this.stores.setSellingStatus(id, dto.approved);
    return { store };
  }

  /** Troca o e-mail com que o dono da loja entra no sistema. */
  @Patch("admin/:id/owner-email")
  @UseGuards(RoleGuard)
  @Roles(UserRole.admin)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async trocarEmailDoDono(
    @Param("id") id: string,
    @Body() dto: TrocarEmailDoDonoDto,
    @CurrentUser() admin: SafeUser,
    @Req() req: Request,
  ): Promise<{ email: string; avisoEnviado: boolean }> {
    return this.lojasAdmin.trocarEmailDoDono(id, dto.email, quemFez(admin, req));
  }

  /** Exclui a loja (soft delete): carros fora do ar, equipe sem acesso, CNPJ e e-mails livres. */
  @Post("admin/:id/delete")
  @UseGuards(RoleGuard)
  @Roles(UserRole.admin)
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async excluirLoja(
    @Param("id") id: string,
    @Body() _dto: ExcluirLojaDto,
    @CurrentUser() admin: SafeUser,
    @Req() req: Request,
  ): Promise<{ deleted: true }> {
    await this.lojasAdmin.excluir(id, quemFez(admin, req));
    return { deleted: true };
  }
}
