/**
 * StoresModule
 *
 * Endpoints de gestão da própria loja (lojista) e do que o admin muda nas lojas (LojasAdminService).
 * Reusa VerificationService pra OTP de phone/whatsapp.
 * Reusa StorageModule pra upload de logo.
 */
import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";

import { PrismaModule } from "../../prisma/prisma.module";
import { EmailModule } from "../email/email.module";
import { StorageModule } from "../storage/storage.module";
import { VerificationModule } from "../verification/verification.module";
import { LojasAdminService } from "./lojas-admin.service";
import { StoresController } from "./stores.controller";
import { StoresService } from "./stores.service";

@Module({
  imports: [PrismaModule, ConfigModule, VerificationModule, StorageModule, EmailModule],
  controllers: [StoresController],
  providers: [StoresService, LojasAdminService],
  exports: [StoresService],
})
export class StoresModule {}
