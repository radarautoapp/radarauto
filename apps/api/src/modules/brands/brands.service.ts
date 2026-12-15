/**
 * BrandsService
 *
 * Lê marcas do nosso banco (populado via seed:brands).
 * Rápido — não depende da FIPE em runtime pra listar.
 *
 * - listWithLogo(): só marcas com logo (default do grid, mais limpo)
 * - search(q): busca em TODAS as marcas (inclui as sem logo, pra casos raros)
 */
import { Injectable } from "@nestjs/common";

import { combinaComABusca, palavrasDaBusca } from "../../common/busca";
import { PrismaService } from "../../prisma/prisma.service";

const BRAND_SELECT = {
  id: true,
  fipeCode: true,
  name: true,
  slug: true,
  logoUrl: true,
  logoFormat: true,
  popular: true,
  order: true,
} as const;

@Injectable()
export class BrandsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Só marcas com logo — usado no grid do wizard. */
  async listWithLogo() {
    return this.prisma.brand.findMany({
      where: { logoUrl: { not: null } },
      orderBy: [{ order: "asc" }, { name: "asc" }],
      select: BRAND_SELECT,
    });
  }

  /** Busca em todas as marcas (com ou sem logo), sem acento: "citroen" acha a Citroën. São ~100: filtra em memória. */
  async search(q: string) {
    const palavras = palavrasDaBusca(q);
    if (palavras.length === 0) return this.listWithLogo();
    const todas = await this.prisma.brand.findMany({
      orderBy: [{ order: "asc" }, { name: "asc" }],
      select: BRAND_SELECT,
    });
    return todas.filter((b) => combinaComABusca(palavras, b.name));
  }
}
