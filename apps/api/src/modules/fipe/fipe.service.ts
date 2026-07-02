/**
 * FipeService
 *
 * Orquestra os providers com fallback: tenta BrasilAPI primeiro,
 * se falhar cai pra Parallelum. Cache em memória (TTL) pra reduzir
 * chamadas externas (marcas/modelos mudam raramente).
 *
 * Filtro invertido (marca → ano → modelos): lista separada de providers
 * (IFipeYearFilterProvider — hoje só o site oficial da FIPE). Como esses
 * endpoints não são API pública oficial, TODO consumidor deve ter fallback
 * (o wizard cai pra lista completa de modelos se este caminho falhar).
 */
import { BadRequestException, Inject, Injectable, Logger } from "@nestjs/common";

import type { FipeBrand, FipeBrandYear, FipeModel, FipePrice, FipeYear } from "@radar/types";

import {
  FIPE_PROVIDERS,
  FIPE_YEAR_FILTER_PROVIDERS,
  FIPE_ZERO_KM_YEAR,
  IFipeProvider,
  IFipeYearFilterProvider,
} from "./fipe.interface";

const CACHE_TTL_MS = 1000 * 60 * 60 * 12; // 12h
const MIN_FILTER_YEAR = 1950;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

@Injectable()
export class FipeService {
  private readonly logger = new Logger(FipeService.name);
  private readonly cache = new Map<string, CacheEntry<unknown>>();

  constructor(
    @Inject(FIPE_PROVIDERS) private readonly providers: IFipeProvider[],
    @Inject(FIPE_YEAR_FILTER_PROVIDERS)
    private readonly yearFilterProviders: IFipeYearFilterProvider[],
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
    // Preço não cacheia (pode variar por mês de referência)
    return this.withFallback(this.providers, (p) => p.getPrice(brandCode, modelCode, yearCode));
  }

  /** Anos de fabricação disponíveis pra marca (32000 = 0 km). */
  async listBrandYears(brandCode: string): Promise<FipeBrandYear[]> {
    return this.cached(`brand-years:${brandCode}`, () =>
      this.withFallback(this.yearFilterProviders, (p) => p.listBrandYears(brandCode)),
    );
  }

  /** Modelos da marca disponíveis num ano (mescla os combustíveis do ano). */
  async listModelsByYear(brandCode: string, year: number): Promise<FipeModel[]> {
    this.validateFilterYear(year);
    return this.cached(`models-by-year:${brandCode}:${year}`, () =>
      this.withFallback(this.yearFilterProviders, (p) => p.listModelsByYear(brandCode, year)),
    );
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
