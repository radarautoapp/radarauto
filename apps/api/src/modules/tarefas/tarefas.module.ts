/**
 * TarefasModule — rotas protegidas que rodam as tarefas automáticas (ver TarefasController).
 */
import { Module } from "@nestjs/common";

import { AuthModule } from "../auth/auth.module";
import { VehiclesModule } from "../vehicles/vehicles.module";
import { TarefasController } from "./tarefas.controller";

@Module({
  imports: [AuthModule, VehiclesModule],
  controllers: [TarefasController],
})
export class TarefasModule {}
