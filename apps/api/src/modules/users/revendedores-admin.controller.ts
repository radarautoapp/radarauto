/**
 * RevendedoresAdminController — [ADMIN] a aba Revendedores.
 *
 *   GET   /users/admin/revendedores             lista de 20 em 20 (?page, ?q, ?filtro=ativos|inativos)
 *   PATCH /users/admin/revendedores/:id/active  { active } → ativa ou inativa (inativar derruba as sessões)
 *
 * Só o admin (RoleGuard + @Roles(admin)); a regra fica no RevendedoresAdminService.
 */
import { Body, Controller, Get, Param, Patch, Query, UseGuards } from "@nestjs/common";
import { UserRole } from "@prisma/client";

import { Roles } from "../../common/decorators/roles.decorator";
import { RoleGuard } from "../../common/guards/role.guard";
import { DefinirAtivoDto } from "./dto/definir-ativo.dto";
import { RevendedoresAdminQueryDto } from "./dto/revendedores-admin-query.dto";
import { RevendedoresAdminService } from "./revendedores-admin.service";

@Controller("users/admin/revendedores")
@UseGuards(RoleGuard)
@Roles(UserRole.admin)
export class RevendedoresAdminController {
  constructor(private readonly revendedores: RevendedoresAdminService) {}

  @Get()
  async listar(@Query() query: RevendedoresAdminQueryDto) {
    return this.revendedores.listar(query);
  }

  @Patch(":id/active")
  async definirAtivo(
    @Param("id") id: string,
    @Body() dto: DefinirAtivoDto,
  ): Promise<{ revendedor: { id: string; active: boolean } }> {
    return { revendedor: await this.revendedores.definirAtivo(id, dto.active) };
  }
}
