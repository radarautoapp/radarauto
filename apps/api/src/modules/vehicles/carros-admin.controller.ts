/**
 * CarrosAdminController — [ADMIN] GET /admin/carros: todos os carros, de 20 em 20
 * (?page, ?q, ?filtro=ativos|aguardando|pausados|vendidos). Só leitura; só o admin.
 * Fica em /admin/carros (e não em /vehicles/admin) porque /vehicles/:id já existe.
 */
import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { UserRole } from "@prisma/client";

import { Roles } from "../../common/decorators/roles.decorator";
import { RoleGuard } from "../../common/guards/role.guard";
import { CarrosAdminService } from "./carros-admin.service";
import { CarrosAdminQueryDto } from "./dto/carros-admin-query.dto";

@Controller("admin/carros")
@UseGuards(RoleGuard)
@Roles(UserRole.admin)
export class CarrosAdminController {
  constructor(private readonly carros: CarrosAdminService) {}

  @Get()
  async listar(@Query() query: CarrosAdminQueryDto) {
    return this.carros.listar(query);
  }
}
