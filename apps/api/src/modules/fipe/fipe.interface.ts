/**
 * IFipeProvider
 *
 * Strategy pra consulta FIPE. Implementações:
 *  - BrasilApiFipeProvider (primary)
 *  - ParallelumFipeProvider (fallback)
 *
 * IFipeYearFilterProvider — capacidade extra de filtro invertido
 * (marca → ano → modelos). Interface separada porque BrasilAPI e
 * Parallelum não têm endpoints pra isso. Implementações:
 *  - FipeOficialProvider (endpoints internos do site oficial da FIPE)
 *
 * Tudo normalizado pros tipos de @radar/types.
 */
import type { FipeBrand, FipeBrandYear, FipeModel, FipePrice, FipeYear } from "@radar/types";

export interface IFipeProvider {
  readonly name: string;
  listBrands(): Promise<FipeBrand[]>;
  listModels(brandCode: string): Promise<FipeModel[]>;
  listYears(brandCode: string, modelCode: string): Promise<FipeYear[]>;
  getPrice(brandCode: string, modelCode: string, yearCode: string): Promise<FipePrice>;
}

export interface IFipeYearFilterProvider {
  readonly name: string;
  /** Anos-modelo disponíveis pra marca (deduplicados; 32000 = 0 km). */
  listBrandYears(brandCode: string): Promise<FipeBrandYear[]>;
  /** Modelos da marca disponíveis num ano (mescla os combustíveis do ano). */
  listModelsByYear(brandCode: string, year: number): Promise<FipeModel[]>;
  /** Código da tabela de referência FIPE vigente (muda 1x/mês; memoizado). */
  getReferenceCode(): Promise<number>;
}

/** Código que a FIPE usa no campo de ano pra veículos 0 km. */
export const FIPE_ZERO_KM_YEAR = 32000;

export const FIPE_PROVIDERS = Symbol("FIPE_PROVIDERS");
export const FIPE_YEAR_FILTER_PROVIDERS = Symbol("FIPE_YEAR_FILTER_PROVIDERS");
