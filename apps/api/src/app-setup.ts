/**
 * configurarApp — a configuração global da API, num lugar só.
 *
 * Propósito: aplica ValidationPipe (Regra 9), o formato de erro (Regra 28), o logger Pino
 *   (Regra 31), CORS e o prefixo /api/v1.
 * Contexto: usado pelos dois jeitos de ligar a API — o servidor normal (main.ts, desenvolvimento
 *   ou qualquer máquina) e a função da Vercel (serverless.ts). Assim os dois ficam iguais.
 * Regras importantes: as origens do CORS vêm de CORS_ORIGINS (separadas por vírgula).
 */
import { ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestExpressApplication } from "@nestjs/platform-express";
import { join } from "path";
import { Logger } from "nestjs-pino";

import { HttpExceptionFilter } from "./common/filters/http-exception.filter";

export function configurarApp(app: NestExpressApplication): void {
  // Storage local: serve arquivos em /uploads (apenas em dev com STORAGE_PROVIDER=local)
  if ((process.env.STORAGE_PROVIDER ?? "local") === "local") {
    app.useStaticAssets(join(process.cwd(), process.env.LOCAL_STORAGE_ROOT ?? "uploads"), {
      prefix: "/uploads/",
    });
  }
  const config = app.get(ConfigService);

  // Logger estruturado (Pino) — Regra 31
  app.useLogger(app.get(Logger));

  // Validação automática via DTOs — Regra 9
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // Formato de erro padronizado — Regra 28
  app.useGlobalFilters(new HttpExceptionFilter());

  // CORS — origens permitidas vêm de env
  const corsOrigins = config.get<string>("CORS_ORIGINS", "http://localhost:3000").split(",");
  app.enableCors({
    origin: corsOrigins,
    credentials: true,
  });

  // API prefix
  app.setGlobalPrefix("api/v1");
}
