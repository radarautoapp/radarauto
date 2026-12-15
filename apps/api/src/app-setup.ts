/**
 * configurarApp — a configuração global da API, num lugar só.
 *
 * Propósito: aplica ValidationPipe (Regra 9), o formato de erro (Regra 28), o logger Pino
 *   (Regra 31), CORS e o prefixo /api/v1.
 * Contexto: usado pelos dois jeitos de ligar a API — o servidor normal (main.ts, desenvolvimento
 *   ou qualquer máquina) e a função da Vercel (serverless.ts). Assim os dois ficam iguais.
 * Regras importantes: as origens do CORS vêm de CORS_ORIGINS (separadas por vírgula). O IP do cliente vem do
 *   X-Forwarded-For só quando quem entrega o pedido é a ponte local da Vercel (`trust proxy` = loopback).
 */
import { ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestExpressApplication } from "@nestjs/platform-express";
import { join } from "path";
import { Logger } from "nestjs-pino";

import { HttpExceptionFilter } from "./common/filters/http-exception.filter";

export function configurarApp(app: NestExpressApplication): void {
  // IP real do cliente. Na Vercel o pedido chega na função por uma ponte local (127.0.0.1) e a Vercel escreve o IP
  // de quem acessou no X-Forwarded-For (ela sobrescreve o que o cliente mandar). Confiando só na ponte local
  // ("loopback"), o req.ip vira o IP do cliente — é por ele que o limite de tentativas (ThrottlerGuard) conta.
  // Sem isso, todo mundo aparecia como 127.0.0.1 e dividia o mesmo limite.
  app.set("trust proxy", "loopback");
  app.disable("x-powered-by");

  // Storage local: serve arquivos em /uploads (apenas em dev com STORAGE_PROVIDER=local)
  if ((process.env.STORAGE_PROVIDER ?? "local") === "local") {
    app.useStaticAssets(join(process.cwd(), process.env.LOCAL_STORAGE_ROOT ?? "uploads"), {
      prefix: "/uploads/",
      // como o bucket público do Supabase (que manda Access-Control-Allow-Origin: *): o card de Meus
      // veículos busca a capa pra mandar junto no WhatsApp (useFotoPraEnviar) — 14/12/2026
      setHeaders: (res) => res.setHeader("Access-Control-Allow-Origin", "*"),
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

  // CORS — origens permitidas vêm de env (obrigatória). Espaço ou barra no fim não barram o login (15/12/2026)
  const corsOrigins = config
    .getOrThrow<string>("CORS_ORIGINS")
    .split(",")
    .map((origem) => origem.trim().replace(/\/+$/, ""))
    .filter(Boolean);
  app.enableCors({
    origin: corsOrigins,
    credentials: true,
  });

  // API prefix
  app.setGlobalPrefix("api/v1");
}
