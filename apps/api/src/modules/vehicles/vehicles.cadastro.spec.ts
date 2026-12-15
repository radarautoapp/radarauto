/**
 * VehiclesService — cadastro sem Categoria e sem Local, com a Avaliação (10/12/2026).
 *
 * O local do carro é sempre o da loja (no cadastro e na edição, o que vier do site é ignorado); a categoria
 * sai do nome do modelo da FIPE (ou fica vazia); os gastos (`expensesNote`) são texto livre só da loja.
 */
import { BadRequestException } from "@nestjs/common";

import { VehiclesService } from "./vehicles.service";

const lojista = { id: "u-dono", role: "lojista", storeId: "loja-1" } as never;

const dtoBase = {
  brand: "Toyota",
  model: "COROLLA XEi 2.0 Flex 16V Aut. 4p",
  version: "XEi",
  year: 2022,
  yearModel: 2022,
  km: 30_000,
  fuel: "Flex",
  transm: "Automático",
  color: "Prata",
  colorHex: "#c0c0c0",
  price: 12_000_000,
  clientPrice: 11_000_000,
  fipe: 12_500_000,
  optionals: [],
};

function servico(loja: { city: string; state: string } = { city: "Blumenau", state: "SC" }) {
  const tx = {
    vehicle: { create: jest.fn(async ({ data }) => data) },
    listing: { create: jest.fn(async ({ data }) => ({ status: data.status })) },
  };
  const existente = {
    id: "v-1",
    storeId: "loja-1",
    category: "Sedan",
    expensesNote: "pneus novos (R$ 1.600)",
    price: 12_000_000,
    clientPrice: 11_000_000,
    photos: ["https://foto/1.webp"],
    listing: {
      id: "l-1",
      status: "ACTIVE",
      createdById: "u-dono",
      views: 0,
      favorites: 0,
      publishedAt: null,
    },
  };
  const prisma = {
    store: {
      findUnique: jest.fn(async ({ select }) =>
        select?.sellingStatus ? { sellingStatus: "APPROVED" } : loja,
      ),
    },
    vehicle: {
      findFirst: jest.fn().mockResolvedValue(existente),
      update: jest.fn(async ({ data }) => ({ ...existente, ...data })),
    },
    listing: { update: jest.fn() },
    $transaction: jest.fn(),
  };
  // dentro da transação: criar usa o `tx`; editar usa o mesmo carro de fora
  prisma.$transaction.mockImplementation(async (fn: (t: unknown) => unknown) =>
    fn({
      $executeRaw: jest.fn(),
      vehicle: {
        ...tx.vehicle,
        findUnique: jest.fn().mockResolvedValue(existente),
        update: prisma.vehicle.update,
      },
      listing: tx.listing,
    }),
  );
  const storage = { upload: jest.fn().mockResolvedValue({ url: "https://foto/nova.webp" }) };
  const service = new VehiclesService(prisma as never, storage as never);
  // sem sharp no teste: a foto "processada" é o próprio buffer
  jest
    .spyOn(service as unknown as { processPhoto: (b: Buffer) => Promise<Buffer> }, "processPhoto")
    .mockImplementation(async (b) => b);
  return { prisma, tx, service };
}

const foto = [{ buffer: Buffer.from("x"), originalname: "a.jpg", mimetype: "image/jpeg" }];

/** O `data` da chamada `i` de um mock do Prisma. */
function dadosDa(mock: jest.Mock, i: number): Record<string, unknown> {
  const chamada = mock.mock.calls[i] as [{ data: Record<string, unknown> }] | undefined;
  if (!chamada) throw new Error(`sem a chamada ${i}`);
  return chamada[0].data;
}

describe("VehiclesService — cadastro (10/12/2026)", () => {
  it("o local é o da loja, mesmo que o site mande outro", async () => {
    const { tx, service } = servico();
    await service.create(lojista, { ...dtoBase, city: "Curitiba", state: "PR" } as never, foto);
    expect(tx.vehicle.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ city: "Blumenau", state: "SC" }) }),
    );
  });

  it("sem categoria, ela sai do nome do modelo da FIPE; sem pista, fica vazia", async () => {
    const { tx, service } = servico();
    await service.create(lojista, dtoBase as never, foto);
    expect(dadosDa(tx.vehicle.create, 0).category).toBe("Sedan");

    await service.create(lojista, { ...dtoBase, model: "Model 3 Long Range" } as never, foto);
    expect(dadosDa(tx.vehicle.create, 1).category).toBe("");
  });

  it("os gastos entram limpos; vazio vira nada", async () => {
    const { tx, service } = servico();
    await service.create(
      lojista,
      { ...dtoBase, expensesNote: "  polimento R$ 350  " } as never,
      foto,
    );
    expect(dadosDa(tx.vehicle.create, 0).expensesNote).toBe("polimento R$ 350");

    await service.create(lojista, { ...dtoBase, expensesNote: "   " } as never, foto);
    expect(dadosDa(tx.vehicle.create, 1).expensesNote).toBeNull();
  });

  it("loja sem cidade cadastrada: recusa antes de subir as fotos", async () => {
    const { tx, service } = servico({ city: "", state: "" });
    await expect(service.create(lojista, dtoBase as never, foto)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(tx.vehicle.create).not.toHaveBeenCalled();
  });
});

describe("VehiclesService — edição (10/12/2026)", () => {
  const edicao = { ...dtoBase, photoOrder: ["https://foto/1.webp"] };

  it("o local volta a ser o da loja e a categoria que o carro tem fica", async () => {
    const { prisma, service } = servico();
    await service.update(lojista, "v-1", { ...edicao, city: "Curitiba", state: "PR" } as never, []);
    expect(prisma.vehicle.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ city: "Blumenau", state: "SC" }),
      }),
    );
    // a ficha não muda na edição (15/12/2026): a categoria nem vai na gravação
    expect(dadosDa(prisma.vehicle.update, 0)).not.toHaveProperty("category");
  });

  it("sem o campo, os gastos ficam; vazio apaga; texto novo troca", async () => {
    const { prisma, service } = servico();
    await service.update(lojista, "v-1", edicao as never, []);
    expect(dadosDa(prisma.vehicle.update, 0).expensesNote).toBe("pneus novos (R$ 1.600)");

    await service.update(lojista, "v-1", { ...edicao, expensesNote: "" } as never, []);
    expect(dadosDa(prisma.vehicle.update, 1).expensesNote).toBeNull();

    await service.update(
      lojista,
      "v-1",
      { ...edicao, expensesNote: "funilaria R$ 800" } as never,
      [],
    );
    expect(dadosDa(prisma.vehicle.update, 2).expensesNote).toBe("funilaria R$ 800");
  });
});
