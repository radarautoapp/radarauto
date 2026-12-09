/**
 * AuthModule
 *
 * Wiring de autenticação.
 * Importa CnpjModule (pra validar lojista) e VerificationModule (pra consumir token).
 */
import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { PassportModule } from "@nestjs/passport";

import { PrismaModule } from "../../prisma/prisma.module";
import { CnpjModule } from "../cnpj/cnpj.module";
import { StoreInvitesModule } from "../store-invites/store-invites.module";
import { VerificationModule } from "../verification/verification.module";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { SubscriptionExpiryService } from "./subscription-expiry.service";
import { JwtStrategy } from "./jwt.strategy";

@Module({
  imports: [
    PrismaModule,
    PassportModule,
    CnpjModule,
    VerificationModule,
    StoreInvitesModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>("JWT_SECRET"),
        signOptions: {
          expiresIn: config.get<string>("JWT_EXPIRES_IN", "7d"),
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, SubscriptionExpiryService],
  exports: [AuthService, SubscriptionExpiryService],
})
export class AuthModule {}
