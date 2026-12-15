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
    listing: {
      update: jest.fn().mockResolvedValue({ status: "ACTIVE" }),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    $executeRaw: jest.fn(),
    $transaction: jest.fn(),
  };
  prisma.$transaction.mockImplementation(async (fn: (t: unknown) => unknown) => fn(prisma));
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

describe("VehiclesService — funcionário só mexe nos carros que ele cadastrou (10/12/2026)", () => {
  const funcionario = { id: "u-ana", role: "funcionario", storeId: "store-1" } as never;

  /** Um carro da loja 1 no ar, cadastrado por `createdById`. */
  function servicoCom(createdById: string) {
    const prisma = {
      vehicle: {
        findFirst: jest.fn().mockResolvedValue({
          id: "v-1",
          storeId: "store-1",
          price: 10_000_000,
          clientPrice: 9_000_000,
          fipe: 11_000_000,
          photos: ["p1"],
          obs: null,
          year: 2020,
          km: 50_000,
          listing: {
            id: "l-1",
            status: "ACTIVE",
            views: 0,
            favorites: 0,
            publishedAt: null,
            createdById,
          },
        }),
        findMany: jest.fn().mockResolvedValue([]),
        update: jest.fn(),
      },
      store: { findUnique: jest.fn().mockResolvedValue({ sellingStatus: "APPROVED" }) },
      listing: { update: jest.fn().mockResolvedValue({ status: "INACTIVE" }) },
      $transaction: jest.fn(),
    };
    return { prisma, service: new VehiclesService(prisma as never, {} as never) };
  }

  it("a lista do funcionário pede só os carros dele; a do lojista, todos os da loja", async () => {
    const { prisma, service } = servicoCom("u-ana");
    await service.list(funcionario);
    expect(prisma.vehicle.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: { storeId: "store-1", deletedAt: null, listing: { createdById: "u-ana" } },
      }),
    );
    await service.list(lojista);
    expect(prisma.vehicle.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({ where: { storeId: "store-1", deletedAt: null } }),
    );
  });

  it("carro de outro (funcionário ou lojista): não abre, não edita, não pausa, não vende, não exclui", async () => {
    const { prisma, service } = servicoCom("u-beto");
    expect(await codigoDoErro(service.findOneForEdit(funcionario, "v-1"))).toBe("NOT_ALLOWED");
    expect(
      await codigoDoErro(service.update(funcionario, "v-1", { photoOrder: ["p1"] } as never, [])),
    ).toBe("NOT_ALLOWED");
    expect(await codigoDoErro(service.setStatus(funcionario, "v-1", "pause"))).toBe("NOT_ALLOWED");
    expect(await codigoDoErro(service.setStatus(funcionario, "v-1", "sell"))).toBe("NOT_ALLOWED");
    expect(await codigoDoErro(service.remove(funcionario, "v-1"))).toBe("NOT_ALLOWED");
    expect(prisma.vehicle.update).not.toHaveBeenCalled();
    expect(prisma.listing.update).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("no carro que ele cadastrou, o funcionário abre (sem o preço de venda) e pausa", async () => {
    const { prisma, service } = servicoCom("u-ana");
    await expect(service.findOneForEdit(funcionario, "v-1")).resolves.toMatchObject({
      id: "v-1",
      price: null,
      clientPrice: 9_000_000,
    });
    await service.setStatus(funcionario, "v-1", "pause");
    expect(prisma.listing.update).toHaveBeenCalled();
  });

  it("o lojista abre e pausa o carro do funcionário", async () => {
    const { prisma, service } = servicoCom("u-ana");
    await expect(service.findOneForEdit(lojista, "v-1")).resolves.toMatchObject({
      id: "v-1",
      price: 10_000_000,
    });
    await service.setStatus(lojista, "v-1", "pause");
    expect(prisma.listing.update).toHaveBeenCalled();
  });
});

describe("VehiclesService — o gestor (11/12/2026)", () => {
  const gestor = { id: "u-gestor", role: "gestor", storeId: "store-1" } as never;

  it("o gestor aprova o carro do funcionário, como o dono", async () => {
    const { prisma, service } = criarServico("APPROVED", "PENDING");
    (prisma.vehicle as unknown as { update: jest.Mock }).update = jest.fn();
    await service.approve(gestor, "v-1", { price: 9_990_000 });
    expect(prisma.listing.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: "ACTIVE" }) }),
    );
  });
});
