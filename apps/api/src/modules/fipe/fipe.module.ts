/**
 * FipeModule
 *
 * Consulta à Tabela FIPE com fallback de providers.
 * Ordem dos providers no array = ordem de tentativa (BrasilAPI → Parallelum).
 *
 * Filtro invertido (marca → ano → modelos): lista separada
 * (FIPE_YEAR_FILTER_PROVIDERS — hoje só o FipeOficialProvider), com cache
 * persistente no Postgres (FipeCache) — por isso importa o PrismaModule.
 */
import { Module } from "@nestjs/common";

import { PrismaModule } from "../../prisma/prisma.module";
import { FipeController } from "./fipe.controller";
import { FIPE_PROVIDERS, FIPE_YEAR_FILTER_PROVIDERS } from "./fipe.interface";
import { FipeService } from "./fipe.service";
import { BrasilApiFipeProvider } from "./providers/brasilapi.provider";
import { FipeOficialProvider } from "./providers/fipe-oficial.provider";
import { ParallelumFipeProvider } from "./providers/parallelum.provider";

@Module({
  imports: [PrismaModule],
  controllers: [FipeController],
  providers: [
    BrasilApiFipeProvider,
    ParallelumFipeProvider,
    FipeOficialProvider,
    {
      provide: FIPE_PROVIDERS,
      inject: [BrasilApiFipeProvider, ParallelumFipeProvider],
      useFactory: (brasil: BrasilApiFipeProvider, parallelum: ParallelumFipeProvider) => [
        brasil,
        parallelum,
      ], // ordem = prioridade
    },
    {
      provide: FIPE_YEAR_FILTER_PROVIDERS,
      inject: [FipeOficialProvider],
      useFactory: (oficial: FipeOficialProvider) => [oficial],
    },
    FipeService,
  ],
  exports: [FipeService],
})
export class FipeModule {}
