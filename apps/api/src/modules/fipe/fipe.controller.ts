/**
 * FipeController
 *
 * Rotas autenticadas (lojista/funcionário usam no wizard):
 *   GET /fipe/marcas
 *   GET /fipe/marcas/:brandCode/anos                                  ← anos da marca (filtro invertido)
 *   GET /fipe/marcas/:brandCode/anos/:year/modelos                    ← modelos da marca no ano
 *   GET /fipe/marcas/:brandCode/modelos
 *   GET /fipe/marcas/:brandCode/modelos/:modelCode/anos
 *   GET /fipe/marcas/:brandCode/modelos/:modelCode/anos/:yearCode/preco
 *
 * As rotas de filtro invertido usam endpoints não-oficiais da FIPE — podem
 * responder 502 (FIPE_PROVIDER_ERROR). O frontend DEVE ter fallback pra
 * lista completa de modelos nesse caso.
 */
import { Controller, Get, Param, ParseIntPipe, UseGuards } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";

import type {
  GetFipePriceResponse,
  ListFipeBrandsResponse,
  ListFipeBrandYearsResponse,
  ListFipeModelsResponse,
  ListFipeYearsResponse,
} from "@radar/types";

import { Roles } from "../../common/decorators/roles.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { RoleGuard } from "../../common/guards/role.guard";
import { FipeService } from "./fipe.service";

// Só quem cadastra carro: as consultas saem pra fontes com limite, e o comprador não usa estas rotas.
@Controller("fipe")
@UseGuards(JwtAuthGuard, RoleGuard)
@Roles("lojista", "gestor", "funcionario", "admin")
@Throttle({ default: { limit: 60, ttl: 60_000 } })
export class FipeController {
  constructor(private readonly fipe: FipeService) {}

  @Get("marcas")
  async brands(): Promise<ListFipeBrandsResponse> {
    const brands = await this.fipe.listBrands();
    return { brands };
  }

  @Get("marcas/:brandCode/anos")
  async brandYears(@Param("brandCode") brandCode: string): Promise<ListFipeBrandYearsResponse> {
    const years = await this.fipe.listBrandYears(brandCode);
    return { years };
  }

  @Get("marcas/:brandCode/anos/:year/modelos")
  async modelsByYear(
    @Param("brandCode") brandCode: string,
    @Param("year", ParseIntPipe) year: number,
  ): Promise<ListFipeModelsResponse> {
    const models = await this.fipe.listModelsByYear(brandCode, year);
    return { models };
  }

  @Get("marcas/:brandCode/modelos")
  async models(@Param("brandCode") brandCode: string): Promise<ListFipeModelsResponse> {
    const models = await this.fipe.listModels(brandCode);
    return { models };
  }

  @Get("marcas/:brandCode/modelos/:modelCode/anos")
  async years(
    @Param("brandCode") brandCode: string,
    @Param("modelCode") modelCode: string,
  ): Promise<ListFipeYearsResponse> {
    const years = await this.fipe.listYears(brandCode, modelCode);
    return { years };
  }

  @Get("marcas/:brandCode/modelos/:modelCode/anos/:yearCode/preco")
  async price(
    @Param("brandCode") brandCode: string,
    @Param("modelCode") modelCode: string,
    @Param("yearCode") yearCode: string,
  ): Promise<GetFipePriceResponse> {
    const price = await this.fipe.getPrice(brandCode, modelCode, yearCode);
    return { price };
  }
}
