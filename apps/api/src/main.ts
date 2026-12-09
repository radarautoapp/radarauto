/**
 * RadarAuto API — Bootstrap (servidor normal)
 *
 * Propósito: ponto de entrada da API NestJS quando ela roda como servidor (desenvolvimento ou
 * qualquer máquina com Node). Na Vercel a entrada é outra (serverless.ts + api/index.js), com a
 * mesma configuração global (app-setup.ts): ValidationPipe (Regra 9), ExceptionFilter (Regra 28),
 * CORS, Logger estruturado (Regra 31).
 */
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import { Logger } from "nestjs-pino";

import { AppModule } from "./app.module";
import { configurarApp } from "./app-setup";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
  configurarApp(app);

  const config = app.get(ConfigService);
  const port = Number(process.env.PORT) || config.get<number>("API_PORT", 3001);
  await app.listen(port, "0.0.0.0");

  const logger = app.get(Logger);
  logger.log(`🚀 RadarAuto API rodando na porta ${port} (/api/v1)`);
}

bootstrap().catch((err) => {
  console.error("Erro fatal ao iniciar API:", err);
  process.exit(1);
});
