/**
 * warm:fipe — aquece o FipeCache (Postgres) com anos e modelos da FIPE.
 *
 * Por quê: o Cloudflare da FIPE bloqueia IPs de datacenter (Railway),
 * então produção não consegue consultar o filtro por ano ao vivo. Este
 * script roda de IP residencial (sua máquina) e grava direto no banco —
 * apontando a DATABASE_URL pro Postgres de produção, o filtro acende lá.
 *
 * Uso:
 *   pnpm --filter @radar/api warm:fipe                     # banco do .env
 *   DATABASE_URL="..." DIRECT_URL="..." pnpm --filter @radar/api warm:fipe
 *
 * Env opcionais:
 *   WARM_BRAND=23      aquece só uma marca (teste)
 *   WARM_YEARS=30      janela de anos pra trás (default 30; futuros sempre entram)
 *   WARM_DELAY_MS=800  pausa entre anos (gentileza com a FIPE)
 *
 * Rate limit (429): espera 30s/60s/120s e tenta de novo — a FIPE pede
 * calma quando o volume sobe; não é bloqueio.
 * Retomada: chaves já gravadas na referência vigente são puladas — pode
 * interromper (Ctrl+C) e rodar de novo que continua de onde parou.
 * Rodar 1x/mês, quando a FIPE virar a referência (primeiros dias do mês).
 */
import "reflect-metadata";

import { PrismaClient, type Prisma } from "@prisma/client";

import type { FipeBrandYear } from "@radar/types";

import { FipeOficialProvider } from "../src/modules/fipe/providers/fipe-oficial.provider";

const prisma = new PrismaClient();
const fipe = new FipeOficialProvider();

const WARM_BRAND = process.env.WARM_BRAND?.trim() || null;
const WARM_YEARS = parseInt(process.env.WARM_YEARS ?? "30", 10);
const WARM_DELAY_MS = parseInt(process.env.WARM_DELAY_MS ?? "800", 10);
const ZERO_KM = 32000;
const MAX_CONSECUTIVE_FAILURES = 20;
const RATE_LIMIT_BACKOFFS_MS = [30_000, 60_000, 120_000];

class AbortWarm extends Error {}

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
const msg = (err: unknown): string => (err instanceof Error ? err.message : String(err));
const isRateLimit = (err: unknown): boolean => msg(err).includes("429");

/** Executa com backoff quando a FIPE responde 429 (rate limit temporário). */
async function withRateLimitRetry<T>(fn: () => Promise<T>, label: string): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      const backoff = RATE_LIMIT_BACKOFFS_MS[attempt];
      if (isRateLimit(err) && backoff !== undefined) {
        console.log(`  ${label}: 429 (rate limit) — aguardando ${backoff / 1000}s...`);
        await sleep(backoff);
        continue;
      }
      throw err;
    }
  }
}

async function upsert(key: string, referenceCode: number, payload: unknown): Promise<void> {
  await prisma.fipeCache.upsert({
    where: { key_referenceCode: { key, referenceCode } },
    create: { key, referenceCode, payload: payload as Prisma.InputJsonValue },
    update: { payload: payload as Prisma.InputJsonValue },
  });
}

async function main(): Promise<void> {
  const startedAt = Date.now();

  const ref = await withRateLimitRetry(() => fipe.getReferenceCode(), "referencia");
  console.log(`Referência FIPE vigente: ${ref}`);
  console.log(`Janela de anos: últimos ${WARM_YEARS} (+ futuros) · pausa ${WARM_DELAY_MS}ms\n`);

  // Retomada: o que já existe nesta referência não é refeito.
  const existing = await prisma.fipeCache.findMany({
    where: { referenceCode: ref },
    select: { key: true },
  });
  const done = new Set(existing.map((e) => e.key));
  if (done.size > 0) console.log(`Retomando: ${done.size} chaves já aquecidas nesta referência.\n`);

  const brands = await prisma.brand.findMany({
    where: WARM_BRAND ? { fipeCode: WARM_BRAND } : undefined,
    select: { fipeCode: true, name: true },
    orderBy: { name: "asc" },
  });
  if (brands.length === 0) {
    console.log("Nenhuma marca encontrada no banco (tabela Brand vazia ou WARM_BRAND inválido).");
    return;
  }
  console.log(`Marcas a aquecer: ${brands.length}\n`);

  const minYear = new Date().getFullYear() - WARM_YEARS;
  let cachedCount = 0;
  let skippedCount = 0;
  let failedCount = 0;
  let consecutiveFailures = 0;

  try {
    for (const [i, b] of brands.entries()) {
      const tag = `[${i + 1}/${brands.length}] ${b.name} (${b.fipeCode})`;

      // 1. anos da marca
      const yearsKey = `brand-years:${b.fipeCode}`;
      let years: FipeBrandYear[];
      try {
        if (done.has(yearsKey)) {
          const row = await prisma.fipeCache.findUnique({
            where: { key_referenceCode: { key: yearsKey, referenceCode: ref } },
          });
          years = (row?.payload as unknown as FipeBrandYear[]) ?? [];
          skippedCount++;
        } else {
          years = await withRateLimitRetry(() => fipe.listBrandYears(b.fipeCode), yearsKey);
          await upsert(yearsKey, ref, years);
          cachedCount++;
          consecutiveFailures = 0;
        }
      } catch (err) {
        failedCount++;
        consecutiveFailures++;
        console.error(`${tag}: anos falharam — ${msg(err)}`);
        if (consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) throw new AbortWarm();
        await sleep(WARM_DELAY_MS * 4);
        continue;
      }

      // 2. modelos por ano (janela; 0 km fora — a UI não oferece)
      const targetYears = years
        .map((y) => y.year)
        .filter((y) => y >= minYear && y < ZERO_KM)
        .sort((a, b2) => b2 - a);

      let brandCached = 0;
      let brandSkipped = 0;
      let brandFailed = 0;
      for (const year of targetYears) {
        const key = `models-by-year:${b.fipeCode}:${year}`;
        if (done.has(key)) {
          brandSkipped++;
          continue;
        }
        try {
          const models = await withRateLimitRetry(
            () => fipe.listModelsByYear(b.fipeCode, year),
            key,
          );
          await upsert(key, ref, models);
          brandCached++;
          cachedCount++;
          consecutiveFailures = 0;
        } catch (err) {
          brandFailed++;
          failedCount++;
          consecutiveFailures++;
          console.error(`  ${key}: falhou — ${msg(err)}`);
          if (consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) throw new AbortWarm();
        }
        await sleep(WARM_DELAY_MS);
      }
      console.log(
        `${tag}: ${targetYears.length} anos (${brandCached} novos, ${brandSkipped} pulados, ${brandFailed} falhas)`,
      );
    }
  } catch (err) {
    if (err instanceof AbortWarm) {
      console.error(
        `\nAbortando: ${MAX_CONSECUTIVE_FAILURES} falhas seguidas (bloqueio ou rede fora). ` +
          "Rode de novo mais tarde — a retomada pula o que já foi feito.",
      );
    } else {
      throw err;
    }
  }

  const minutes = ((Date.now() - startedAt) / 60000).toFixed(1);
  const total = await prisma.fipeCache.count({ where: { referenceCode: ref } });
  console.log(
    `\nFim em ${minutes}min · ${cachedCount} chaves novas · ${skippedCount} puladas · ` +
      `${failedCount} falhas · ${total} chaves na referência ${ref}.`,
  );
}

main()
  .catch((err) => {
    console.error("Erro fatal:", msg(err));
    process.exitCode = 1;
  })
  .finally(() => void prisma.$disconnect());
