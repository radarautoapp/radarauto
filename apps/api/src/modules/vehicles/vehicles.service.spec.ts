/**
 * VehiclesService — anúncio só volta pro ar com a loja liberada pra vender.
 *
 * Quando o admin revoga a venda (stores.service.setSellingStatus), o catálogo esconde os carros da loja
 * (catalog.service: NA_VITRINE). Estes testes garantem a outra metade: a loja revogada não consegue pôr anúncio de
 * volta no ar (reativar, desfazer "vendido" ou aprovar o anúncio de um funcionário).
 */
import { ForbiddenException } from "@nestjs/common";

import { VehiclesService } from "./vehicles.service";

const lojista = { id: "u-1", role: "lojista", storeId: "store-1" } as never;

function criarServico(sellingStatus: "APPROVED" | "NONE", statusDoAnuncio: string) {
  const prisma = {
    vehicle: {
      findFirst: jest.fn().mockResolvedValue({
        id: "v-1",
        storeId: "store-1",
        price: 10_000_000,
        fipe: 11_000_000,
        photos: ["p1"],
        obs: null,
        year: 2020,
        km: 50_000,
        listing: { id: "l-1", status: statusDoAnuncio, views: 0, favorites: 0, publishedAt: null },
      }),
    },
    store: { findUnique: jest.fn().mockResolvedValue({ sellingStatus }) },
    listing: { update: jest.fn().mockResolvedValue({ status: "ACTIVE" }) },
  };
  const service = new VehiclesService(prisma as never, {} as never);
  return { prisma, service };
}

async function codigoDoErro(promessa: Promise<unknown>): Promise<string | undefined> {
  try {
    await promessa;
    return undefined;
  } catch (erro) {
    expect(erro).toBeInstanceOf(ForbiddenException);
    return ((erro as ForbiddenException).getResponse() as { code?: string }).code;
  }
}

describe("VehiclesService — loja revogada não põe anúncio no ar", () => {
  it("reativar anúncio pausado de loja revogada é recusado", async () => {
    const { prisma, service } = criarServico("NONE", "INACTIVE");
    expect(await codigoDoErro(service.setStatus(lojista, "v-1", "activate"))).toBe(
      "SELLING_NOT_APPROVED",
    );
    expect(prisma.listing.update).not.toHaveBeenCalled();
  });

  it("desfazer 'vendido' de loja revogada é recusado", async () => {
    const { prisma, service } = criarServico("NONE", "SOLD");
    expect(await codigoDoErro(service.setStatus(lojista, "v-1", "unsell"))).toBe(
      "SELLING_NOT_APPROVED",
    );
    expect(prisma.listing.update).not.toHaveBeenCalled();
  });

  it("aprovar anúncio pendente de loja revogada é recusado", async () => {
    const { prisma, service } = criarServico("NONE", "PENDING");
    expect(await codigoDoErro(service.approve(lojista, "v-1", { price: 4_990_000 }))).toBe(
      "SELLING_NOT_APPROVED",
    );
    expect(prisma.listing.update).not.toHaveBeenCalled();
  });

  it("pausar continua permitido mesmo com a loja revogada", async () => {
    const { prisma, service } = criarServico("NONE", "ACTIVE");
    await service.setStatus(lojista, "v-1", "pause");
    expect(prisma.listing.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: "INACTIVE" }) }),
    );
  });

  it("loja liberada reativa normalmente", async () => {
    const { prisma, service } = criarServico("APPROVED", "INACTIVE");
    await service.setStatus(lojista, "v-1", "activate");
    expect(prisma.listing.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: "ACTIVE" }) }),
    );
  });
});
