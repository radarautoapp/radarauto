/**
 * App Module — Root module
 *
 * Composição raiz da API (Modular Monolith, Regra 23).
 */
import { MiddlewareConsumer, Module, NestModule } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { ScheduleModule } from "@nestjs/schedule";
import { LoggerModule } from "nestjs-pino";

import {
  CAMPOS_ESCONDIDOS_NO_LOG,
  CENSURA_DO_LOG,
  pedidoSemSegredo,
} from "./common/logging/log-sem-segredo";
import { CorrelationIdMiddleware } from "./common/middleware/correlation-id.middleware";
import { configSchema } from "./config/env.validation";
import { JwtAuthGuard } from "./common/guards/jwt-auth.guard";
import { AuthModule } from "./modules/auth/auth.module";
import { CnpjModule } from "./modules/cnpj/cnpj.module";
import { HealthModule } from "./modules/health/health.module";
import { SessionsModule } from "./modules/sessions/sessions.module";
import { EmailModule } from "./modules/email/email.module";
import { StorageModule } from "./modules/storage/storage.module";
import { FipeModule } from "./modules/fipe/fipe.module";
import { BrandsModule } from "./modules/brands/brands.module";
import { PricingModule } from "./modules/pricing/pricing.module";
import { LocationsModule } from "./modules/locations/locations.module";
import { VehiclesModule } from "./modules/vehicles/vehicles.module";
import { CatalogModule } from "./modules/catalog/catalog.module";
import { LeadsModule } from "./modules/leads/leads.module";
import { EmployeesModule } from "./modules/employees/employees.module";
import { StoresModule } from "./modules/stores/stores.module";
import { StoreInvitesModule } from "./modules/store-invites/store-invites.module";
import { TarefasModule } from "./modules/tarefas/tarefas.module";
import { UsersModule } from "./modules/users/users.module";
import { VerificationModule } from "./modules/verification/verification.module";
import { PrismaModule } from "./prisma/prisma.module";

@Module({
  imports: [
    // Na Vercel (VERCEL definido) não há processo de pé pra agendar: as tarefas rodam pela rota
    // protegida /api/v1/interno/tarefas/*, chamada pela agenda do Supabase (TarefasModule).
    ...(process.env.VERCEL ? [] : [ScheduleModule.forRoot()]),
    VehiclesModule,
    CatalogModule,
    LeadsModule,
    LocationsModule,
    PricingModule,
    BrandsModule,
    FipeModule,
    EmailModule,
    EmployeesModule,
    StorageModule,
    StoresModule,
    StoreInvitesModule,
    SessionsModule,
    UsersModule,
    ConfigModule.forRoot({
      isGlobal: true,
      validate: configSchema,
      envFilePath: [".env.local", ".env"],
    }),

    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),

    LoggerModule.forRoot({
      pinoHttp: {
        autoLogging: true,
        transport:
          process.env.NODE_ENV === "production"
            ? undefined
            : { target: "pino-pretty", options: { singleLine: true, colorize: true } },
        // Segredo e dado pessoal nunca vão pro log da Vercel (common/logging/log-sem-segredo.ts).
        redact: { paths: CAMPOS_ESCONDIDOS_NO_LOG, censor: CENSURA_DO_LOG },
        serializers: { req: pedidoSemSegredo },
        customProps: (req) => ({
          correlationId: (req as { correlationId?: string }).correlationId,
        }),
      },
    }),

    PrismaModule,
    AuthModule,
    CnpjModule,
    VerificationModule,
    HealthModule,
    TarefasModule,
  ],
  providers: [
    // O limite de tentativas vem primeiro: pedido barrado não chega a consultar a sessão no banco.
    // Ele conta por IP do cliente — ver `trust proxy` em app-setup.ts.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(CorrelationIdMiddleware).forRoutes("*");
  }
}
