/**
 * VehiclesService — os dois preços (09/12/2026).
 *
 * Preço do cliente: o que o dono do carro pede (o funcionário cadastra; o comprador nunca vê).
 * Preço de venda (`price`): o que o comprador vê; só o dono da loja (lojista/admin) vê e edita, e define
 * ao publicar o carro que o funcionário cadastrou.
 */
import { BadRequestException } from "@nestjs/common";

import { VehiclesService } from "./vehicles.service";

const lojista = { id: "u-1", role: "lojista", storeId: "store-1" } as never;
const funcionario = { id: "u-2", role: "funcionario", storeId: "store-1" } as never;

type Precos = { venda: number; cliente: number };
type Interno = {
  precosDoCadastro(user: unknown, dto: { price?: number; clientPrice?: number }): Precos;
  precosDaEdicao(
    user: unknown,
    dto: { price?: number; clientPrice?: number },
    atual: { price: number; clientPrice: number | null; listing: { status: string } | null },
  ): Precos;
};

const carro = {
  id: "v-1",
  storeId: "store-1",
  brand: "Toyota",
  model: "COROLLA",
  version: "XEi",
  year: 2022,
  yearModel: 2023,
  km: 28_000,
  color: "Branco",
  price: 1_000_000,
  clientPrice: 1_000_000,
  fipe: 1_100_000,
  city: "Blumenau",
  state: "SC",
  photos: ["p1"],
  obs: null,
  delivery: false,
  createdAt: new Date("2026-12-09T12:00:00Z"),
};

function servico(extra: Record<string, unknown> = {}) {
  const prisma = {
    vehicle: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn().mockResolvedValue({}),
    },
    store: {
      findUnique: jest
        .fn()
        .mockResolvedValue({ sellingStatus: "APPROVED", city: "Blumenau", state: "SC" }),
    },
    listing: {
      update: jest.fn().mockResolvedValue({ status: "ACTIVE" }),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    $executeRaw: jest.fn(),
    $transaction: jest.fn(),
    ...extra,
  };
  prisma.$transaction.mockImplementation(async (fn: (t: unknown) => unknown) => fn(prisma));
  const service = new VehiclesService(prisma as never, {} as never);
  return { prisma, service, interno: service as unknown as Interno };
}

describe("VehiclesService — os dois preços", () => {
  it("cadastro do funcionário: o preço dele é o do cliente; o de venda fica provisório igual", () => {
    const { interno } = servico();
    expect(interno.precosDoCadastro(funcionario, { clientPrice: 1_000_000 })).toEqual({
      venda: 1_000_000,
      cliente: 1_000_000,
    });
    // site antigo mandava o preço do funcionário em `price`
    expect(interno.precosDoCadastro(funcionario, { price: 1_000_000 })).toEqual({
      venda: 1_000_000,
      cliente: 1_000_000,
    });
    expect(() => interno.precosDoCadastro(funcionario, {})).toThrow(BadRequestException);
  });

  it("cadastro do dono: o de venda é obrigatório; o do cliente, se faltar, fica igual", () => {
    const { interno } = servico();
    expect(interno.precosDoCadastro(lojista, { price: 1_200_000, clientPrice: 1_000_000 })).toEqual(
      {
        venda: 1_200_000,
        cliente: 1_000_000,
      },
    );
    expect(interno.precosDoCadastro(lojista, { price: 1_200_000 })).toEqual({
      venda: 1_200_000,
      cliente: 1_200_000,
    });
    expect(() => interno.precosDoCadastro(lojista, { clientPrice: 1_000_000 })).toThrow(
      BadRequestException,
    );
  });

  it("edição do funcionário não mexe no preço de venda de carro no ar", () => {
    const { interno } = servico();
    const noAr = { price: 1_200_000, clientPrice: 1_000_000, listing: { status: "ACTIVE" } };
    expect(interno.precosDaEdicao(funcionario, { clientPrice: 900_000 }, noAr)).toEqual({
      venda: 1_200_000,
      cliente: 900_000,
    });
    // aguardando o dono: o provisório acompanha o do cliente
    const aguardando = { ...noAr, price: 1_000_000, listing: { status: "PENDING" } };
    expect(interno.precosDaEdicao(funcionario, { clientPrice: 900_000 }, aguardando)).toEqual({
      venda: 900_000,
      cliente: 900_000,
    });
  });

  it("edição do dono muda o de venda e guarda o do cliente", () => {
    const { interno } = servico();
    const noAr = { price: 1_200_000, clientPrice: 1_000_000, listing: { status: "ACTIVE" } };
    expect(interno.precosDaEdicao(lojista, { price: 1_300_000 }, noAr)).toEqual({
      venda: 1_300_000,
      cliente: 1_000_000,
    });
  });

  it("publicar o carro do funcionário grava o preço de venda que o dono escolheu", async () => {
    const { prisma, service } = servico();
    prisma.vehicle.findFirst.mockResolvedValue({
      ...carro,
      clientPrice: null, // carro cadastrado antes dos dois preços
      listing: { id: "l-1", status: "PENDING", views: 0, favorites: 0, publishedAt: null },
    });

    await service.approve(lojista, "v-1", { price: 1_200_000 });

    expect(prisma.vehicle.update).toHaveBeenCalledWith({
      where: { id: "v-1" },
      data: { price: 1_200_000, clientPrice: 1_000_000 },
    });
    // só aprova se ainda estiver aguardando (dois donos ao mesmo tempo)
    expect(prisma.listing.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "l-1", status: "PENDING" },
        data: expect.objectContaining({ status: "ACTIVE" }),
      }),
    );
  });

  it("outro dono aprovou primeiro: NOT_PENDING, e o preço dele fica", async () => {
    const { prisma, service } = servico();
    prisma.vehicle.findFirst.mockResolvedValue({
      ...carro,
      listing: { id: "l-1", status: "PENDING", views: 0, favorites: 0, publishedAt: null },
    });
    prisma.listing.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.approve(lojista, "v-1", { price: 1 })).rejects.toMatchObject({
      response: { code: "NOT_PENDING" },
    });
    expect(prisma.vehicle.update).not.toHaveBeenCalled();
  });

  it("o negociador salva enquanto o dono publica: vale o preço relido depois da trava", async () => {
    const aguardando = {
      ...carro,
      optionals: [],
      listing: {
        id: "l-1",
        status: "PENDING",
        createdById: "u-2",
        views: 0,
        favorites: 0,
        publishedAt: null,
      },
    };
    const { prisma, service } = servico();
    prisma.vehicle.findFirst.mockResolvedValue(aguardando);
    prisma.store.findUnique.mockResolvedValue({
      sellingStatus: "APPROVED",
      city: "Blumenau",
      state: "SC",
    });
    // quando a trava libera, o dono já pôs no ar por R$ 12.000
    prisma.vehicle.findUnique.mockResolvedValue({
      price: 1_200_000,
      clientPrice: 1_000_000,
      listing: { status: "ACTIVE" },
    });
    prisma.vehicle.update.mockResolvedValue({ ...aguardando, price: 1_200_000 });

    await service.update(
      funcionario,
      "v-1",
      { ...carro, clientPrice: 900_000, photoOrder: ["p1"] } as never,
      [],
    );

    expect(prisma.vehicle.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ price: 1_200_000, clientPrice: 900_000 }),
      }),
    );
  });

  it("a edição não troca a ficha nem a FIPE, mesmo que o pedido mande outras", async () => {
    const { prisma, service } = servico();
    const noAr = {
      ...carro,
      optionals: [],
      listing: {
        id: "l-1",
        status: "ACTIVE",
        createdById: "u-2",
        views: 0,
        favorites: 0,
        publishedAt: null,
      },
    };
    prisma.vehicle.findFirst.mockResolvedValue(noAr);
    prisma.vehicle.findUnique.mockResolvedValue(noAr);
    prisma.vehicle.update.mockResolvedValue(noAr);

    await service.update(
      funcionario,
      "v-1",
      {
        ...carro,
        brand: "Ferrari",
        km: 1,
        fipe: 900_000_000,
        clientPrice: 900_000,
        photoOrder: ["p1"],
      } as never,
      [],
    );

    const { data } = prisma.vehicle.update.mock.calls[0]![0] as { data: Record<string, unknown> };
    for (const campo of ["brand", "model", "version", "year", "yearModel", "km", "fipe", "plate"])
      expect(data).not.toHaveProperty(campo);
  });

  it("a lista e a edição não mandam o preço de venda pro funcionário", async () => {
    const { prisma, service } = servico();
    const linha = {
      ...carro,
      price: 1_200_000,
      listing: {
        status: "ACTIVE",
        views: 3,
        favorites: 1,
        expiresAt: null,
        createdBy: { name: "Ana" },
      },
    };
    prisma.vehicle.findMany.mockResolvedValue([linha]);
    // o carro é do funcionário (u-2): desde 10/12/2026 ele só abre os carros que cadastrou
    prisma.vehicle.findFirst.mockResolvedValue({
      ...linha,
      listing: { status: "ACTIVE", createdById: "u-2" },
    });

    const [doFuncionario] = await service.list(funcionario);
    expect(doFuncionario).toMatchObject({ price: null, clientPrice: 1_000_000 });
    const [doDono] = await service.list(lojista);
    expect(doDono).toMatchObject({ price: 1_200_000, clientPrice: 1_000_000 });

    const edicao = await service.findOneForEdit(funcionario, "v-1");
    expect(edicao).toMatchObject({ price: null, clientPrice: 1_000_000 });
  });
});
