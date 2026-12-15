/**
 * VehiclesService — ajustes de 12/12/2026: até 30 fotos (subidas antes, em lotes, só da pasta da loja), os
 * dois campos novos da ficha (único dono e revisado na concessionária até) e o "voltou pro topo" de Meus
 * veículos (criar, ativar, tirar da pausa, aprovar ou salvar com o anúncio no ar).
 */
import { BadRequestException, ForbiddenException } from "@nestjs/common";

import { VehiclesService } from "./vehicles.service";

const lojista = { id: "u-dono", role: "lojista", storeId: "loja-1" } as never;
const comprador = { id: "u-comp", role: "revendedor", storeId: null } as never;

const BASE = "https://cdn.teste/storage/v1/object/public";
const fotoDaLoja = (n: number, loja = "loja-1"): string =>
  `${BASE}/vehicles/${loja}/novas/${n}.webp`;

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

function servico(status = "ACTIVE") {
  const tx = {
    vehicle: { create: jest.fn(async ({ data }) => data) },
    listing: { create: jest.fn(async ({ data }) => ({ status: data.status })) },
  };
  const existente = {
    id: "v-1",
    storeId: "loja-1",
    category: "Sedan",
    expensesNote: null,
    singleOwner: true,
    dealerServiceKm: 40_000,
    price: 12_000_000,
    clientPrice: 11_000_000,
    photos: [fotoDaLoja(0)],
    listing: {
      id: "l-1",
      status,
      createdById: "u-dono",
      views: 0,
      favorites: 0,
      publishedAt: null,
    },
  };
  const prisma = {
    store: {
      findUnique: jest.fn(async ({ select }) =>
        select?.sellingStatus ? { sellingStatus: "APPROVED" } : { city: "Joinville", state: "SC" },
      ),
    },
    vehicle: {
      findFirst: jest.fn().mockResolvedValue(existente),
      findMany: jest.fn().mockResolvedValue([]),
      update: jest.fn(async ({ data }) => ({ ...existente, ...data })),
    },
    listing: { update: jest.fn().mockResolvedValue({ status: "ACTIVE" }) },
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
  let n = 0;
  const storage = {
    upload: jest.fn(async ({ key }: { key: string }) => ({ url: `${BASE}/vehicles/${key}`, key })),
    extractKey: jest.fn((url: string) =>
      url.startsWith(BASE) ? url.slice(BASE.length + 1) : null,
    ),
  };
  const service = new VehiclesService(prisma as never, storage as never);
  // sem sharp no teste: a foto "processada" é o próprio buffer
  jest
    .spyOn(service as unknown as { processPhoto: (b: Buffer) => Promise<Buffer> }, "processPhoto")
    .mockImplementation(async (b) => {
      n += 1;
      return b;
    });
  return { prisma, tx, storage, service, existente, processadas: () => n };
}

const arquivo = { buffer: Buffer.from("x"), originalname: "a.jpg", mimetype: "image/jpeg" };

/** O `data` da chamada `i` de um mock do Prisma. */
function dadosDa(mock: jest.Mock, i = 0): Record<string, unknown> {
  const chamada = mock.mock.calls[i] as [{ data: Record<string, unknown> }] | undefined;
  if (!chamada) throw new Error(`sem a chamada ${i}`);
  return chamada[0].data;
}

describe("Fotos subidas antes, até 30 (12/12/2026)", () => {
  it("POST /vehicles/photos: só quem é da loja; até 6 por vez; vão pra pasta da loja", async () => {
    const { service, storage } = servico();
    await expect(service.uploadPhotos(comprador, [arquivo as never])).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    await expect(
      service.uploadPhotos(
        lojista,
        Array.from({ length: 7 }, () => arquivo as never),
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    const { urls } = await service.uploadPhotos(lojista, [arquivo as never, arquivo as never]);
    expect(urls).toHaveLength(2);
    for (const url of urls) expect(url).toContain("/vehicles/loja-1/novas/");
    expect(storage.upload).toHaveBeenCalledTimes(2);
  });

  it("cadastro com 30 URLs da loja passa (sem subir nada de novo); 31 não", async () => {
    const { service, tx, processadas } = servico();
    const trinta = Array.from({ length: 30 }, (_, i) => fotoDaLoja(i));
    await service.create(lojista, { ...dtoBase, photoUrls: trinta } as never, []);
    expect(dadosDa(tx.vehicle.create).photos).toEqual(trinta);
    expect(processadas()).toBe(0);

    await expect(
      service.create(lojista, { ...dtoBase, photoUrls: [...trinta, fotoDaLoja(30)] } as never, []),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("foto de outra loja ou de fora do nosso armazenamento não entra", async () => {
    const { service } = servico();
    await expect(
      service.create(lojista, { ...dtoBase, photoUrls: [fotoDaLoja(1, "loja-2")] } as never, []),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.create(lojista, { ...dtoBase, photoUrls: ["https://site.ruim/x.webp"] } as never, []),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("edição aceita a foto que acabou de subir (da loja) e recusa a de outra loja", async () => {
    const { service, prisma } = servico();
    await service.update(
      lojista,
      "v-1",
      { ...dtoBase, photoOrder: [fotoDaLoja(0), fotoDaLoja(9)] } as never,
      [],
    );
    expect(dadosDa(prisma.vehicle.update).photos).toEqual([fotoDaLoja(0), fotoDaLoja(9)]);

    await expect(
      service.update(
        lojista,
        "v-1",
        { ...dtoBase, photoOrder: [fotoDaLoja(9, "loja-2")] } as never,
        [],
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe("Ficha: único dono e revisado na concessionária (12/12/2026)", () => {
  it("o cadastro grava os dois (sem eles: não é único dono e sem revisão)", async () => {
    const { service, tx } = servico();
    await service.create(
      lojista,
      {
        ...dtoBase,
        photoUrls: [fotoDaLoja(1)],
        singleOwner: true,
        dealerServiceKm: 60_000,
      } as never,
      [],
    );
    expect(dadosDa(tx.vehicle.create)).toMatchObject({
      singleOwner: true,
      dealerServiceKm: 60_000,
    });

    await service.create(lojista, { ...dtoBase, photoUrls: [fotoDaLoja(2)] } as never, []);
    expect(dadosDa(tx.vehicle.create, 1)).toMatchObject({
      singleOwner: false,
      dealerServiceKm: null,
    });
  });

  it("a edição troca; sem os campos (site antigo) mantém; null apaga a revisão", async () => {
    const { service, prisma } = servico();
    const ordem = { photoOrder: [fotoDaLoja(0)] };
    await service.update(lojista, "v-1", { ...dtoBase, ...ordem } as never, []);
    expect(dadosDa(prisma.vehicle.update)).toMatchObject({
      singleOwner: true,
      dealerServiceKm: 40_000,
    });

    await service.update(
      lojista,
      "v-1",
      { ...dtoBase, ...ordem, singleOwner: false, dealerServiceKm: null } as never,
      [],
    );
    expect(dadosDa(prisma.vehicle.update, 1)).toMatchObject({
      singleOwner: false,
      dealerServiceKm: null,
    });
  });
});

describe("Meus veículos: quem voltou pro ar vai pro topo (12/12/2026)", () => {
  it("a lista ordena pelo último 'voltou pro topo' e depois pela criação", async () => {
    const { service, prisma } = servico();
    await service.list(lojista);
    expect(prisma.vehicle.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: [
          { listing: { bumpedAt: { sort: "desc", nulls: "last" } } },
          { createdAt: "desc" },
        ],
      }),
    );
  });

  it("cadastrar já entra no topo", async () => {
    const { service, tx } = servico();
    await service.create(lojista, { ...dtoBase, photoUrls: [fotoDaLoja(1)] } as never, []);
    expect(dadosDa(tx.listing.create).bumpedAt).toBeInstanceOf(Date);
  });

  it("salvar a edição com o anúncio no ar sobe; pausado não sobe", async () => {
    const noAr = servico("ACTIVE");
    await noAr.service.update(
      lojista,
      "v-1",
      { ...dtoBase, photoOrder: [fotoDaLoja(0)] } as never,
      [],
    );
    expect(dadosDa(noAr.prisma.listing.update).bumpedAt).toBeInstanceOf(Date);

    const pausado = servico("INACTIVE");
    await pausado.service.update(
      lojista,
      "v-1",
      { ...dtoBase, photoOrder: [fotoDaLoja(0)] } as never,
      [],
    );
    expect(dadosDa(pausado.prisma.listing.update).bumpedAt).toBeUndefined();
  });

  it("tirar da pausa sobe; pausar não", async () => {
    const pausado = servico("INACTIVE");
    await pausado.service.setStatus(lojista, "v-1", "activate");
    expect(dadosDa(pausado.prisma.listing.update).bumpedAt).toBeInstanceOf(Date);

    const noAr = servico("ACTIVE");
    await noAr.service.setStatus(lojista, "v-1", "pause");
    expect(dadosDa(noAr.prisma.listing.update).bumpedAt).toBeUndefined();
  });
});

describe("Mensagem do WhatsApp com a ficha toda (14/12/2026)", () => {
  it("a lista de Meus veículos manda a ficha, os opcionais, a avaliação e as observações", async () => {
    const { service, prisma } = servico();
    prisma.vehicle.findMany.mockResolvedValueOnce([
      {
        id: "v1",
        brand: "Toyota",
        model: "Corolla",
        version: "XEi",
        year: 2022,
        yearModel: 2023,
        km: 28000,
        color: "Prata",
        price: 9500000,
        clientPrice: 8800000,
        fipe: 11040000,
        city: "Blumenau",
        state: "SC",
        photos: ["a.webp"],
        delivery: false,
        createdAt: new Date("2026-12-14T12:00:00Z"),
        transm: "Automático",
        fuel: "Flex",
        singleOwner: true,
        dealerServiceKm: 60000,
        optionals: ["Ar-condicionado", "Multimídia"],
        obs: "IPVA 2026 pago",
        expensesNote: "Pneus novos",
        listing: {
          status: "PENDING",
          views: 0,
          favorites: 0,
          expiresAt: null,
          createdBy: { name: "Maria" },
        },
      },
    ]);
    const [carro] = await service.list(lojista);
    expect(carro).toMatchObject({
      transm: "Automático",
      fuel: "Flex",
      singleOwner: true,
      dealerServiceKm: 60000,
      optionals: ["Ar-condicionado", "Multimídia"],
      expensesNote: "Pneus novos",
      obs: "IPVA 2026 pago",
    });
  });
});
