/**
 * PricingController
 *
 * POST /pricing/recommend — calcula o Preço Recomendado RadarAuto.
 * Autenticado (usado no step de preço do wizard).
 */
import { Body, Controller, Post, UseGuards } from "@nestjs/common";

import type { RecommendPriceResponse } from "@radar/types";

import { Roles } from "../../common/decorators/roles.decorator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { RoleGuard } from "../../common/guards/role.guard";
import { RecommendPriceDto } from "./dto/recommend-price.dto";
import { PricingService } from "./pricing.service";

@Controller("pricing")
@UseGuards(JwtAuthGuard, RoleGuard)
@Roles("lojista", "gestor", "funcionario", "admin")
export class PricingController {
  constructor(private readonly pricing: PricingService) {}

  @Post("recommend")
  async recommend(@Body() dto: RecommendPriceDto): Promise<RecommendPriceResponse> {
    return this.pricing.recommend({
      fipeCents: dto.fipeCents,
      brand: dto.brand,
      model: dto.model,
      category: dto.category,
      year: dto.year,
      optionals: dto.optionals,
    });
  }
}
