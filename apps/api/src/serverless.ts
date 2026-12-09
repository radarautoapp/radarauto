/**
 * Entrada da API na Vercel (função serverless)
 *
 * Propósito: a Vercel chama esta função a cada pedido (api/index.js → aqui). A API Nest é montada
 *   uma vez por instância e reaproveitada nos pedidos seguintes (a primeira chamada depois de um
 *   tempo parada demora ~1–2 s; as outras, não).
 * Contexto: mesma configuração do servidor normal (app-setup.ts). Na Vercel não há tarefa agendada
 *   (o ScheduleModule fica de fora quando VERCEL está definido): as tarefas rodam pela rota
 *   protegida /api/v1/interno/tarefas/*, chamada pela agenda do Supabase.
 * Regras importantes: se a montagem falhar (ex.: variável de ambiente faltando), o erro aparece no
 *   log da Vercel e a próxima chamada tenta de novo.
 */
import type { IncomingMessage, ServerResponse } from "http";

import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";

import { AppModule } from "./app.module";
import { configurarApp } from "./app-setup";

type Tratador = (req: IncomingMessage, res: ServerResponse) => void;

let montando: Promise<Tratador> | null = null;

async function montar(): Promise<Tratador> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
  configurarApp(app);
  await app.init();
  return app.getHttpAdapter().getInstance() as Tratador;
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (!montando) {
    montando = montar().catch((err: unknown) => {
      montando = null;
      throw err;
    });
  }
  const tratador = await montando;
  tratador(req, res);
}
