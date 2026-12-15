/**
 * CarrosAdminService — [ADMIN] a aba Carros: todos os carros de todas as lojas.
 *
 * Propósito: o admin vê o estoque inteiro da Flashcar, de 20 em 20 (common/paginacao.ts).
 * Regras importantes:
 *  - Só leitura. Carro apagado (deletedAt) não aparece.
 *  - Filtro pela situação do anúncio: No ar (ACTIVE), Aguardando (PENDING), Pausados (INACTIVE),
 *    Vendidos (SOLD); "Todos" inclui o resto (rascunho, vencido, bloqueado).
 *  - Busca em marca, modelo, versão, placa e nome da loja. A contagem das pílulas respeita a busca.
 *  - "No ar" de verdade (na vitrine) também exige a loja Ativa: a linha avisa quando a loja está
 *    inativa (`loja.ativa = false`), porque aí o carro não aparece pros revendedores.
 * Usado por: CarrosAdminController (GET /admin/carros).
 */
import { Injectable } from "@nestjs/common";
import { ListingStatus, Prisma } from "@prisma/client";

import { paginar, PaginaInfo, rodape, textoDaBusca } from "../../common/paginacao";
import { PrismaService } from "../../prisma/prisma.service";
import { CarrosAdminQueryDto, FiltroCarros } from "./dto/carros-admin-query.dto";

const STATUS_DO_FILTRO: Record<Exclude<FiltroCarros, "todos">, ListingStatus> = {
  ativos: ListingStatus.ACTIVE,
  aguardando: ListingStatus.PENDING,
  pausados: ListingStatus.INACTIVE,
  vendidos: ListingStatus.SOLD,
};

export interface CarroAdmin {
  id: string;
  brand: string;
  model: string;
  version: string;
  year: number;
  yearModel: number;
  km: number;
  price: number;
  fipe: number;
  city: string;
  state: string;
  foto: string | null;
  createdAt: Date;
  status: ListingStatus | null;
  views: number;
  interessados: number;
  loja: { id: string; name: string; ativa: boolean };
}

export interface ContagemCarros {
  todos: number;
  ativos: number;
  aguardando: number;
  pausados: number;
  vendidos: number;
}

@Injectable()
export class CarrosAdminService {
  constructor(private readonly prisma: PrismaService) {}

  async listar(
    query: CarrosAdminQueryDto = {},
  ): Promise<PaginaInfo & { carros: CarroAdmin[]; contagem: ContagemCarros }> {
    const { page, pageSize, skip, take } = paginar(query);
    const q = textoDaBusca(query.q);
    const base: Prisma.VehicleWhereInput = {
      deletedAt: null,
      // palavra por palavra ("honda civic" = marca Honda + modelo Civic), cada uma em qualquer campo
      ...(q
        ? {
            AND: q
              .split(/\s+/)
              .slice(0, 8)
              .map((palavra) => {
                // a placa é guardada sem traço: "ABC-1D23" acha, e um pedaço dela também
                const placa = palavra.replace(/[^A-Za-z0-9]/g, "");
                return {
                  OR: [
                    { brand: { contains: palavra, mode: "insensitive" as const } },
                    { model: { contains: palavra, mode: "insensitive" as const } },
                    { version: { contains: palavra, mode: "insensitive" as const } },
                    ...(placa
                      ? [{ plate: { contains: placa, mode: "insensitive" as const } }]
                      : []),
                    {
                      store: { is: { name: { contains: palavra, mode: "insensitive" as const } } },
                    },
                  ],
                };
              }),
          }
        : {}),
    };
    const comStatus = (status: ListingStatus): Prisma.VehicleWhereInput => ({
      AND: [base, { listing: { is: { status } } }],
    });
    const where =
      query.filtro && query.filtro !== "todos" ? comStatus(STATUS_DO_FILTRO[query.filtro]) : base;

    const [todos, ativos, aguardando, pausados, vendidos, total, carros] = await Promise.all([
      this.prisma.vehicle.count({ where: base }),
      this.prisma.vehicle.count({ where: comStatus(ListingStatus.ACTIVE) }),
      this.prisma.vehicle.count({ where: comStatus(ListingStatus.PENDING) }),
      this.prisma.vehicle.count({ where: comStatus(ListingStatus.INACTIVE) }),
      this.prisma.vehicle.count({ where: comStatus(ListingStatus.SOLD) }),
      this.prisma.vehicle.count({ where }),
      this.prisma.vehicle.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take,
        select: {
          id: true,
          brand: true,
          model: true,
          version: true,
          year: true,
          yearModel: true,
          km: true,
          price: true,
          fipe: true,
          city: true,
          state: true,
          photos: true,
          createdAt: true,
          store: { select: { id: true, name: true, sellingStatus: true } },
          listing: { select: { status: true, views: true, _count: { select: { leads: true } } } },
        },
      }),
    ]);

    return {
      ...rodape(total, page, pageSize),
      contagem: { todos, ativos, aguardando, pausados, vendidos },
      carros: carros.map((v) => ({
        id: v.id,
        brand: v.brand,
        model: v.model,
        version: v.version,
        year: v.year,
        yearModel: v.yearModel,
        km: v.km,
        price: v.price,
        fipe: v.fipe,
        city: v.city,
        state: v.state,
        foto: v.photos[0] ?? null,
        createdAt: v.createdAt,
        status: v.listing?.status ?? null,
        views: v.listing?.views ?? 0,
        interessados: v.listing?._count.leads ?? 0,
        loja: { id: v.store.id, name: v.store.name, ativa: v.store.sellingStatus === "APPROVED" },
      })),
    };
  }
}
