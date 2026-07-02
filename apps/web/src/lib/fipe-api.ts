/**
 * lib/fipe-api.ts
 */
import type {
  GetFipePriceResponse,
  ListFipeBrandYearsResponse,
  ListFipeModelsResponse,
  ListFipeYearsResponse,
} from "@radar/types";

import { apiFetch } from "./api";

export const fipeApi = {
  /** Anos de fabricação disponíveis pra marca (32000 = 0 km, vem primeiro). */
  async brandYears(brandCode: string): Promise<ListFipeBrandYearsResponse> {
    return apiFetch<ListFipeBrandYearsResponse>(
      `/fipe/marcas/${encodeURIComponent(brandCode)}/anos`,
      { method: "GET" },
    );
  },

  /**
   * Modelos da marca disponíveis num ano (combustíveis mesclados no backend).
   * Rota usa endpoints não-oficiais da FIPE — pode falhar (502); o wizard
   * cai pra models() completo nesse caso.
   */
  async modelsByYear(brandCode: string, year: number): Promise<ListFipeModelsResponse> {
    return apiFetch<ListFipeModelsResponse>(
      `/fipe/marcas/${encodeURIComponent(brandCode)}/anos/${encodeURIComponent(String(year))}/modelos`,
      { method: "GET" },
    );
  },

  async models(brandCode: string): Promise<ListFipeModelsResponse> {
    return apiFetch<ListFipeModelsResponse>(
      `/fipe/marcas/${encodeURIComponent(brandCode)}/modelos`,
      { method: "GET" },
    );
  },

  async years(brandCode: string, modelCode: string): Promise<ListFipeYearsResponse> {
    return apiFetch<ListFipeYearsResponse>(
      `/fipe/marcas/${encodeURIComponent(brandCode)}/modelos/${encodeURIComponent(modelCode)}/anos`,
      { method: "GET" },
    );
  },

  async price(
    brandCode: string,
    modelCode: string,
    yearCode: string,
  ): Promise<GetFipePriceResponse> {
    return apiFetch<GetFipePriceResponse>(
      `/fipe/marcas/${encodeURIComponent(brandCode)}/modelos/${encodeURIComponent(modelCode)}/anos/${encodeURIComponent(yearCode)}/preco`,
      { method: "GET" },
    );
  },
};
