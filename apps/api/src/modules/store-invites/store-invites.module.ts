/**
 * StoreInvitesModule — convite de lojista (o admin convida; o lojista se cadastra pelo link).
 * Exporta o service pro AuthModule (o cadastro do lojista consome o convite).
 */
import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";

import { PrismaModule } from "../../prisma/prisma.module";
import { EmailModule } from "../email/email.module";
import { StoreInvitesController } from "./store-invites.controller";
import { StoreInvitesService } from "./store-invites.service";

@Module({
  imports: [PrismaModule, ConfigModule, EmailModule],
  controllers: [StoreInvitesController],
  providers: [StoreInvitesService],
  exports: [StoreInvitesService],
})
export class StoreInvitesModule {}
