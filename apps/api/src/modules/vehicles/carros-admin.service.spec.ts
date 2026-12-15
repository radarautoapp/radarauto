/**
 * Aba Carros do admin: filtro pela situação do anúncio, contagem das pílulas, página e o aviso de
 * loja inativa.
 */
import { CarrosAdminService } from "./carros-admin.service";

function criar() {
  const prisma = {
    vehicle: {
      count: jest.fn(async () => 7),
      findMany: jest.fn(async (): Promise<unknown[]> => []),
    },
  };
  return { prisma, service: new CarrosAdminService(prisma as never) };
}

describe("CarrosAdminService.listar", () => {
  it("filtro Pausados vira INACTIVE, com busca e página 2", async () => {
    const { prisma, service } = criar();

    const res = await service.listar({ filtro: "pausados", q: " polo ", page: 2 });

    const chamada = prisma.vehicle.findMany.mock.calls[0] as unknown as [Record<string, unknown>];
    const busca = chamada[0];
    expect(busca).toMatchObject({ skip: 20, take: 20, orderBy: { createdAt: "desc" } });
    expect(JSON.stringify(busca.where)).toContain('"status":"INACTIVE"');
    expect(JSON.stringify(busca.where)).toContain('"contains":"polo"');
    expect(res).toMatchObject({
      page: 2,
      pageSize: 20,
      total: 7,
      totalPages: 1,
      contagem: { todos: 7, ativos: 7, aguardando: 7, pausados: 7, vendidos: 7 },
    });
  });

  it("a busca vai palavra por palavra, e a placa é achada com ou sem traço", async () => {
    const { prisma, service } = criar();

    await service.listar({ q: "honda abc-1d23" });

    const chamada = prisma.vehicle.findMany.mock.calls[0] as unknown as [
      { where: { AND: [{ AND: { OR: Record<string, unknown>[] }[] }] } },
    ];
    const texto = JSON.stringify(chamada[0].where);
    expect(texto).toContain('"brand":{"contains":"honda"');
    expect(texto).toContain('"plate":{"contains":"abc1d23"');
  });

  it("monta a linha: capa, interessados e a loja inativa", async () => {
    const { prisma, service } = criar();
    prisma.vehicle.findMany.mockResolvedValueOnce([
      {
        id: "v1",
        brand: "Volkswagen",
        model: "Polo",
        version: "Highline",
        year: 2023,
        yearModel: 2023,
        km: 32000,
        price: 6890000,
        fipe: 7990000,
        city: "Blumenau",
        state: "SC",
        photos: ["https://fotos/capa.jpg", "https://fotos/2.jpg"],
        createdAt: new Date("2026-12-01"),
        store: { id: "s1", name: "Flash Car", sellingStatus: "NONE" },
        listing: { status: "ACTIVE", views: 40, _count: { leads: 3 } },
      },
    ]);

    const { carros } = await service.listar({});

    expect(carros[0]).toMatchObject({
      foto: "https://fotos/capa.jpg",
      status: "ACTIVE",
      views: 40,
      interessados: 3,
      loja: { id: "s1", name: "Flash Car", ativa: false },
    });
  });
});
