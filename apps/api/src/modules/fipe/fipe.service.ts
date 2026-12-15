/**
 * FipeService
 *
 * Orquestra os providers com fallback: tenta BrasilAPI primeiro,
 * se falhar cai pra Parallelum. Cache em memória (TTL) pra reduzir
 * chamadas externas (marcas/modelos mudam raramente).
 *
 * Filtro invertido (marca → ano → modelos): lista separada de providers
 * (IFipeYearFilterProvider — hoje só o site oficial da FIPE), com TRÊS
 * camadas de resiliência, porque o Cloudflare da FIPE bloqueia IPs de
 * datacenter (produção no Railway vive bloqueada):
 *   1. Memória (TTL 12h) — rápido, zera a cada deploy.
 *   2. Provider ao vivo — funciona em dev (IP residencial); no sucesso,
 *      write-through pro Postgres (FipeCache, carimbado pela referência).
 *   3. Postgres (FipeCache) — lê a entrada mais recente da chave; em prod
 *      é populado pelo script warm:fipe (rodado da máquina do dev, 1x/mês).
 * Circuit breaker: uma falha do provider pausa novas tentativas por 10min
 * (vai direto pro Postgres, sem pagar timeout por requisição).
 * Se tudo falhar, propaga 502 — o wizard cai pra lista completa (fallback).
 */
import { BadRequestException, HttpException, Inject, Injectable, Logger } from "@nestjs/common";
import type { Prisma } from "@prisma/client";

import type { FipeBrand, FipeBrandYear, FipeModel, FipePrice, FipeYear } from "@radar/types";

import { PrismaService } from "../../prisma/prisma.service";
import {
  FIPE_PROVIDERS,
  FIPE_YEAR_FILTER_PROVIDERS,
  FIPE_ZERO_KM_YEAR,
  IFipeProvider,
  IFipeYearFilterProvider,
} from "./fipe.interface";

const CACHE_TTL_MS = 1000 * 60 * 60 * 12; // 12h (memória)
const YEAR_FILTER_BREAKER_MS = 1000 * 60 * 10; // 10min sem re-tentar após falha
const MIN_FILTER_YEAR = 1950;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

@Injectable()
export class FipeService {
  private readonly logger = new Logger(FipeService.name);
  private readonly cache = new Map<string, CacheEntry<unknown>>();
  /** Circuit breaker do caminho de filtro por ano (timestamp até quando pular o provider). */
  private yearFilterBlockedUntil = 0;

  constructor(
    @Inject(FIPE_PROVIDERS) private readonly providers: IFipeProvider[],
    @Inject(FIPE_YEAR_FILTER_PROVIDERS)
    private readonly yearFilterProviders: IFipeYearFilterProvider[],
    private readonly prisma: PrismaService,
  ) {}

  async listBrands(): Promise<FipeBrand[]> {
    return this.cached("brands", () => this.withFallback(this.providers, (p) => p.listBrands()));
  }

  async listModels(brandCode: string): Promise<FipeModel[]> {
    return this.cached(`models:${brandCode}`, () =>
      this.withFallback(this.providers, (p) => p.listModels(brandCode)),
    );
  }

  async listYears(brandCode: string, modelCode: string): Promise<FipeYear[]> {
    return this.cached(`years:${brandCode}:${modelCode}`, () =>
      this.withFallback(this.providers, (p) => p.listYears(brandCode, modelCode)),
    );
  }

  async getPrice(brandCode: string, modelCode: string, yearCode: string): Promise<FipePrice> {
    // Guardado em memória por CACHE_TTL_MS: o valor só muda na virada do mês, e quem preenche o cadastro vai e volta
    // no mesmo carro. Poupa a fonte, que tem limite de consultas.
    return this.cached(`price:${brandCode}:${modelCode}:${yearCode}`, () =>
      this.withFallback(this.providers, (p) => p.getPrice(brandCode, modelCode, yearCode)),
    );
  }

  /** Anos-modelo disponíveis pra marca (32000 = 0 km). */
  async listBrandYears(brandCode: string): Promise<FipeBrandYear[]> {
    return this.yearFilterCached(`brand-years:${brandCode}`, (p) => p.listBrandYears(brandCode));
  }

  /** Modelos da marca disponíveis num ano (mescla os combustíveis do ano). */
  async listModelsByYear(brandCode: string, year: number): Promise<FipeModel[]> {
    this.validateFilterYear(year);
    return this.yearFilterCached(`models-by-year:${brandCode}:${year}`, (p) =>
      p.listModelsByYear(brandCode, year),
    );
  }

  // ---- caminho do filtro por ano: memória → provider (breaker) → Postgres ----

  private async yearFilterCached<T>(
    key: string,
    fn: (provider: IFipeYearFilterProvider) => Promise<T>,
  ): Promise<T> {
    const mem = this.cache.get(key);
    if (mem && mem.expiresAt > Date.now()) {
      return mem.value as T;
    }

    let providerError: unknown;
    if (Date.now() >= this.yearFilterBlockedUntil) {
      try {
        const value = await this.withFallback(this.yearFilterProviders, fn);
        this.cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
        // write-through best-effort (persistCache não lança). Esperado, não solto: na Vercel a gravação
        // solta congelava junto com a cópia da API e travava a ligação com o banco (09/12/2026).
        await this.persistCache(key, value);
        return value;
      } catch (err) {
        providerError = err;
        this.yearFilterBlockedUntil = Date.now() + YEAR_FILTER_BREAKER_MS;
        this.logger.warn({
          msg: "fipe.yearfilter.breaker_open",
          key,
          retryInMinutes: YEAR_FILTER_BREAKER_MS / 60000,
        });
      }
    }

    const fromDb = await this.readCache<T>(key);
    if (fromDb !== null) {
      this.cache.set(key, { value: fromDb, expiresAt: Date.now() + CACHE_TTL_MS });
      return fromDb;
    }

    throw (
      providerError ??
      new HttpException(
        { code: "FIPE_PROVIDER_ERROR", message: "Filtro FIPE indisponível no momento." },
        502,
      )
    );
  }

  /** Grava no FipeCache carimbado pela referência vigente. Nunca derruba a request. */
  private async persistCache(key: string, value: unknown): Promise<void> {
    try {
      const provider = this.yearFilterProviders[0];
      if (!provider) return;
      const referenceCode = await provider.getReferenceCode();
      await this.prisma.fipeCache.upsert({
        where: { key_referenceCode: { key, referenceCode } },
        create: { key, referenceCode, payload: value as Prisma.InputJsonValue },
        update: { payload: value as Prisma.InputJsonValue },
      });
    } catch (err) {
      this.logger.warn({
        msg: "fipe.cache.persist_failed",
        key,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  /** Lê a entrada mais recente da chave (independe de saber a referência atual). */
  private async readCache<T>(key: string): Promise<T | null> {
    try {
      const row = await this.prisma.fipeCache.findFirst({
        where: { key },
        orderBy: { referenceCode: "desc" },
      });
      return row ? (row.payload as T) : null;
    } catch (err) {
      // Tabela ausente (migration pendente) ou banco fora: trata como cache vazio.
      this.logger.warn({
        msg: "fipe.cache.read_failed",
        key,
        error: err instanceof Error ? err.message : String(err),
      });
      return null;
    }
  }

  private validateFilterYear(year: number): void {
    const max = new Date().getFullYear() + 2;
    const valid = year === FIPE_ZERO_KM_YEAR || (year >= MIN_FILTER_YEAR && year <= max);
    if (!valid) {
      throw new BadRequestException({
        code: "FIPE_INVALID_YEAR",
        message: "Ano inválido pra filtro FIPE.",
        details: { year },
      });
    }
  }

  private async withFallback<T, P extends { name: string }>(
    providers: P[],
    fn: (provider: P) => Promise<T>,
  ): Promise<T> {
    let lastError: unknown;
    for (const provider of providers) {
      try {
        return await fn(provider);
      } catch (err) {
        lastError = err;
        this.logger.warn({
          msg: "fipe.provider.failed",
          provider: provider.name,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }
    throw lastError ?? new Error("Todos os providers FIPE falharam");
  }

  private async cached<T>(key: string, fn: () => Promise<T>): Promise<T> {
    const hit = this.cache.get(key);
    if (hit && hit.expiresAt > Date.now()) {
      return hit.value as T;
    }
    const value = await fn();
    this.cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
    return value;
  }
}
