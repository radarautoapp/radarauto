/**
 * UsersModule
 *
 * Endpoints de gestão de perfil próprio.
 * Reusa VerificationService pra reverificar telefone.
 */
import { Module } from "@nestjs/common";

import { PrismaModule } from "../../prisma/prisma.module";
import { VerificationModule } from "../verification/verification.module";
import { RevendedoresAdminController } from "./revendedores-admin.controller";
import { RevendedoresAdminService } from "./revendedores-admin.service";
import { UsersController } from "./users.controller";
import { UsersService } from "./users.service";

@Module({
  imports: [PrismaModule, VerificationModule],
  controllers: [UsersController, RevendedoresAdminController],
  providers: [UsersService, RevendedoresAdminService],
  exports: [UsersService],
})
export class UsersModule {}
