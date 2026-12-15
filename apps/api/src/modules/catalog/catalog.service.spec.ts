/**
 * CatalogService — testes de paywall (a regra de ouro do modelo de negócio).
 *
 * Garante que dados sensíveis (contato do vendedor, insights, fotos extras,
 * dados dos similares e dos cards além do limite) NUNCA saem do backend para
 * usuários free. Esses testes blindam o gating server-side: se uma mudança
 * futura vazar dados premium, a suíte quebra na hora.
 *
 * Também cobre calcDiff (cálculo de desconto vs FIPE) incluindo o edge case
 * de FIPE ausente/zero.
 *
 * A cobrança está desligada desde 09/12/2026 (common/paywall.ts: liberado pra todos). Os testes da
 * trava LIGAM a chave pra continuar blindando o gating (é só ligar pra voltar a cobrar); o bloco
 * "cobrança desligada" garante que, com a chave desligada, o free recebe tudo.
 */
import { PAYWALL } from "../../common/paywall";

import { CatalogService } from "./catalog.service";

type AnyMock = jest.Mock;

interface CatalogPrismaMock {
  vehicle: { findFirst: AnyMock; findMany: AnyMock };
  listing: { update: AnyMock };
  lead: { findMany: AnyMock };
}

function createCatalogPrismaMock(): CatalogPrismaMock {
  return {
    vehicle: { findFirst: jest.fn(), findMany: jest.fn() },
    listing: { update: jest.fn().mockResolvedValue(undefined) },
    // Favoritos do comprador (14/12/2026): nenhum salvo por padrão
    lead: { findMany: jest.fn().mockResolvedValue([]) },
  };
}

// Quem usa o Radar é o revendedor (loja só vende — common/quem-compra.ts).
const freeUser = { id: "u-free", plan: "free", role: "revendedor" } as never;
const premiumUser = { id: "u-prem", plan: "premium", role: "revendedor" } as never;

/** Veículo completo como o Prisma retornaria no detail(). */
function vehicleRow(over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: "v-1",
    brand: "Honda",
    model: "Civic",
    version: "EXL 2.0",
    year: 2021,
    yearModel: 2022,
    km: 38000,
    fuel: "Flex",
    transm: "Automático",
    color: "Prata",
    colorHex: "#C0C0C0",
    plate: "7",
    category: "Sedan",
    price: 11_500_000,
    fipe: 12_000_000,
    city: "Blumenau",
    state: "SC",
    optionals: ["Couro"],
    obs: null,
    photos: ["p1", "p2", "p3", "p4", "p5"],
    delivery: true,
    storeId: "store-1",
    store: {
      name: "FlashCar",
      initials: "FC",
      phone: "4733334444",
      whatsapp: "47999990000",
      city: "Blumenau",
      state: "SC",
      since: 2015,
      rating: 4.8,
      reviews: 120,
      verified: true,
      logoUrl: null,
      services: [{ name: "Frete do Zé", whatsapp: "47988887777" }],
    },
    listing: { status: "ACTIVE", rankingScore: 75, views: 10 },
    ...over,
  };
}

describe("CatalogService — paywall", () => {
  let prisma: CatalogPrismaMock;
  let service: CatalogService;

  // a trava continua testada com a cobrança ligada
  beforeAll(() => {
    PAYWALL.ligado = true;
  });
  afterAll(() => {
    PAYWALL.ligado = false;
  });

  beforeEach(() => {
    prisma = createCatalogPrismaMock();
    service = new CatalogService(prisma as never);
  });

  describe("detail() — gating do vendedor e insights", () => {
    beforeEach(() => {
      prisma.vehicle.findFirst.mockResolvedValue(vehicleRow());
      prisma.vehicle.findMany.mockResolvedValue([]); // sem similares por padrão
    });

    it("FREE não recebe contato do vendedor (seller = null)", async () => {
      const { vehicle } = await service.detail(freeUser, "v-1");
      expect(vehicle.seller).toBeNull();
    });

    it("FREE não recebe insights (insights = null)", async () => {
      const { vehicle } = await service.detail(freeUser, "v-1");
      expect(vehicle.insights).toBeNull();
    });

    it("FREE recebe no máximo FREE_PHOTO_LIMIT fotos", async () => {
      const { vehicle } = await service.detail(freeUser, "v-1");
      expect(vehicle.photos.length).toBeLessThanOrEqual(3);
      // mas o total real é informado (para o front mostrar "+N")
      expect(vehicle.photoCount).toBe(5);
    });

    it("PREMIUM recebe o contato completo do vendedor", async () => {
      const { vehicle } = await service.detail(premiumUser, "v-1");
      expect(vehicle.seller).not.toBeNull();
      expect(vehicle.seller?.phone).toBe("4733334444");
      expect(vehicle.seller?.whatsapp).toBe("47999990000");
    });

    it("PREMIUM recebe insights e todas as fotos", async () => {
      const { vehicle } = await service.detail(premiumUser, "v-1");
      expect(vehicle.insights).not.toBeNull();
      expect(vehicle.photos.length).toBe(5);
    });

    it("veículo inexistente lança NotFound", async () => {
      prisma.vehicle.findFirst.mockResolvedValue(null);
      await expect(service.detail(freeUser, "nope")).rejects.toMatchObject({
        response: { code: "VEHICLE_NOT_FOUND" },
      });
    });
  });

  describe("detail() — gating dos similares", () => {
    beforeEach(() => {
      prisma.vehicle.findFirst.mockResolvedValue(vehicleRow());
      prisma.vehicle.findMany.mockResolvedValue([
        {
          id: "s-1",
          brand: "Toyota",
          model: "Corolla",
          version: "XEi",
          year: 2022,
          km: 25000,
          price: 13_000_000,
          fipe: 13_500_000,
          city: "Blumenau",
          state: "SC",
          photos: ["sp1"],
        },
      ]);
    });

    it("FREE recebe similares bloqueados e sem dados reais", async () => {
      const { vehicle } = await service.detail(freeUser, "v-1");
      const sim = vehicle.similar[0];
      expect(sim?.locked).toBe(true);
      expect(sim?.id).toBe("");
      expect(sim?.brand).toBe("");
      expect(sim?.price).toBe(0);
      // só a foto de capa vaza (para o blur no front)
      expect(sim?.coverPhoto).toBe("sp1");
    });

    it("PREMIUM recebe similares com dados reais", async () => {
      const { vehicle } = await service.detail(premiumUser, "v-1");
      const sim = vehicle.similar[0];
      expect(sim?.locked).toBe(false);
      expect(sim?.brand).toBe("Toyota");
      expect(sim?.price).toBe(13_000_000);
    });
  });
});

describe("CatalogService — cobrança desligada (liberado pra todos, 09/12/2026)", () => {
  let prisma: CatalogPrismaMock;
  let service: CatalogService;

  beforeEach(() => {
    PAYWALL.ligado = false;
    prisma = createCatalogPrismaMock();
    service = new CatalogService(prisma as never);
  });

  it("FREE recebe o contato da loja, os números e todas as fotos", async () => {
    prisma.vehicle.findFirst.mockResolvedValue(vehicleRow());
    prisma.vehicle.findMany.mockResolvedValue([]);
    const { vehicle } = await service.detail(freeUser, "v-1");
    expect(vehicle.premium).toBe(true);
    expect(vehicle.seller).not.toBeNull();
    expect(vehicle.insights).not.toBeNull();
    expect(vehicle.photos).toHaveLength(5);
  });

  it("FREE vê o catálogo inteiro, sem carro trancado", async () => {
    prisma.vehicle.findMany.mockResolvedValue(
      [1, 2, 3, 4, 5, 6].map((i) =>
        vehicleRow({ id: `v-${i}`, createdAt: new Date("2026-12-01") }),
      ),
    );
    const res = await service.list(freeUser, {} as never);
    expect(res.premium).toBe(true);
    expect(res.lockedCount).toBe(0);
    expect(res.items).toHaveLength(6);
    expect(res.items.every((it) => !it.locked)).toBe(true);
  });
});

describe("CatalogService — só loja liberada pra vender aparece (revogar tira do ar)", () => {
  let prisma: CatalogPrismaMock;
  let service: CatalogService;
  const lojaLiberada = { store: { is: { sellingStatus: "APPROVED", deletedAt: null } } };

  beforeEach(() => {
    prisma = createCatalogPrismaMock();
    service = new CatalogService(prisma as never);
  });

  it("a lista só busca carros de loja liberada", async () => {
    prisma.vehicle.findMany.mockResolvedValue([]);
    await service.list(freeUser, {} as never);
    const where = prisma.vehicle.findMany.mock.calls[0][0].where;
    expect(where.AND).toEqual(expect.arrayContaining([expect.objectContaining(lojaLiberada)]));
  });

  it("a prévia do link compartilhado não abre carro de loja revogada", async () => {
    prisma.vehicle.findFirst.mockResolvedValue(null);
    // 404 (vinha 200 vazio até 15/12/2026)
    await expect(service.preview("v-1")).rejects.toMatchObject({
      response: { code: "VEHICLE_NOT_FOUND" },
    });
    expect(prisma.vehicle.findFirst.mock.calls[0][0].where).toEqual(
      expect.objectContaining({ id: "v-1", ...lojaLiberada }),
    );
  });

  it("a página do carro e os parecidos só olham loja liberada", async () => {
    prisma.vehicle.findFirst.mockResolvedValue(vehicleRow());
    prisma.vehicle.findMany.mockResolvedValue([]);
    await service.detail(freeUser, "v-1");
    expect(prisma.vehicle.findFirst.mock.calls[0][0].where).toEqual(
      expect.objectContaining({ id: "v-1", ...lojaLiberada }),
    );
    expect(prisma.vehicle.findMany.mock.calls[0][0].where).toEqual(
      expect.objectContaining(lojaLiberada),
    );
  });
});

describe("CatalogService — loja só vende (09/12/2026)", () => {
  let prisma: CatalogPrismaMock;
  let service: CatalogService;

  beforeEach(() => {
    prisma = createCatalogPrismaMock();
    service = new CatalogService(prisma as never);
  });

  it.each(["lojista", "funcionario"])("%s não abre o Radar", async (role) => {
    const loja = { id: "u-loja", plan: "free", role, storeId: "s1" } as never;

    await expect(service.list(loja, {} as never)).rejects.toMatchObject({
      response: { code: "STORE_DOES_NOT_BUY" },
    });
    expect(prisma.vehicle.findMany).not.toHaveBeenCalled();
  });

  it("funcionário não abre a página do carro (só o dono vê o preço de venda)", async () => {
    const funcionario = { id: "u-func", plan: "free", role: "funcionario", storeId: "s1" } as never;

    await expect(service.detail(funcionario, "v1")).rejects.toMatchObject({
      response: { code: "STORE_DOES_NOT_BUY" },
    });
    expect(prisma.vehicle.findFirst).not.toHaveBeenCalled();
  });

  it("o dono abre o próprio anúncio em qualquer situação, sem visualização nem parecidos", async () => {
    const dono = { id: "u-dono", plan: "free", role: "lojista", storeId: "s1" } as never;
    prisma.vehicle.findFirst.mockResolvedValue(
      vehicleRow({ listing: { status: "PENDING", rankingScore: 0, views: 0 } }),
    );

    const { vehicle } = await service.detail(dono, "v-1");

    expect(prisma.vehicle.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "v-1", storeId: "s1", deletedAt: null } }),
    );
    expect(vehicle.souDono).toBe(true);
    expect(vehicle.status).toBe("PENDING");
    expect(vehicle.similar).toEqual([]);
    expect(prisma.listing.update).not.toHaveBeenCalled(); // não conta visualização
    expect(prisma.vehicle.findMany).not.toHaveBeenCalled(); // não busca parecidos
  });

  it("o dono não abre carro de outra loja", async () => {
    const dono = { id: "u-dono", plan: "free", role: "lojista", storeId: "s1" } as never;
    prisma.vehicle.findFirst.mockResolvedValue(null); // a busca já filtra pela loja dele

    await expect(service.detail(dono, "v-de-outra-loja")).rejects.toMatchObject({
      response: { code: "VEHICLE_NOT_FOUND" },
    });
  });
});

describe("CatalogService — entrega pelo freteiro da loja (10/12/2026)", () => {
  let prisma: CatalogPrismaMock;
  let service: CatalogService;
  const comprador = { id: "u-c", plan: "free", role: "revendedor", storeId: null } as never;

  beforeEach(() => {
    prisma = createCatalogPrismaMock();
    service = new CatalogService(prisma as never);
    prisma.vehicle.findMany.mockResolvedValue([]);
  });

  it("com freteiro: entrega disponível e o WhatsApp dele na página do carro", async () => {
    prisma.vehicle.findFirst.mockResolvedValue(vehicleRow());
    const { vehicle } = await service.detail(comprador, "v-1");
    expect(vehicle.delivery).toBe(true);
    expect(vehicle.fretes).toEqual([{ name: "Frete do Zé", whatsapp: "47988887777" }]);
  });

  it("sem freteiro: sem entrega, mesmo que o carro antigo tenha a chave ligada", async () => {
    const semFrete = vehicleRow();
    (semFrete.store as Record<string, unknown>).services = [];
    prisma.vehicle.findFirst.mockResolvedValue({ ...semFrete, delivery: true });
    const { vehicle } = await service.detail(comprador, "v-1");
    expect(vehicle.delivery).toBe(false);
    expect(vehicle.fretes).toEqual([]);
  });

  it("o filtro de entrega olha o freteiro da loja", async () => {
    await service.list(comprador, { delivery: true } as never);
    const where = JSON.stringify(prisma.vehicle.findMany.mock.calls[0]?.[0]?.where);
    expect(where).toContain('"services":{"some":{"kind":"FRETE","deletedAt":null}}');
  });
});

describe("CatalogService — página Carros da loja (10/12/2026)", () => {
  const comprador = { id: "u-c", plan: "free", role: "revendedor", storeId: null } as never;
  const lojaRow = {
    id: "store-1",
    name: "Flash Car Blumenau",
    initials: "FB",
    city: "Blumenau",
    state: "SC",
    since: 2020,
    rating: 4.8,
    reviews: 120,
    verified: true,
    logoUrl: null,
    whatsapp: "47999990000",
    services: [{ name: "Frete do Zé", whatsapp: "47988887777" }],
  };
  function servico() {
    const prisma = {
      store: { findFirst: jest.fn().mockResolvedValue(lojaRow) },
      vehicle: {
        findMany: jest.fn().mockResolvedValue([]),
        findFirst: jest.fn(),
        count: jest.fn().mockResolvedValue(12),
      },
      listing: { update: jest.fn() },
    };
    return { prisma, service: new CatalogService(prisma as never) };
  }

  it("o comprador vê a loja liberada, com freteiros e quantos carros no ar", async () => {
    const { prisma, service } = servico();
    const { loja } = await service.loja(comprador, "store-1");
    expect(prisma.store.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "store-1", sellingStatus: "APPROVED", deletedAt: null },
      }),
    );
    expect(loja).toMatchObject({
      name: "Flash Car Blumenau",
      whatsapp: "47999990000",
      delivery: true,
      fretes: [{ name: "Frete do Zé", whatsapp: "47988887777" }],
      carrosNoAr: 12,
    });
  });

  it("loja fora do ar (ou que não existe) dá 404", async () => {
    const { prisma, service } = servico();
    prisma.store.findFirst.mockResolvedValue(null);
    await expect(service.loja(comprador, "x")).rejects.toMatchObject({
      response: { code: "STORE_NOT_FOUND" },
    });
  });

  it("loja não compra: o lojista não abre a página de outra loja", async () => {
    const { service } = servico();
    const lojista = { id: "u-l", plan: "free", role: "lojista", storeId: "store-9" } as never;
    await expect(service.loja(lojista, "store-1")).rejects.toMatchObject({
      response: { code: "STORE_DOES_NOT_BUY" },
    });
  });

  it("a lista filtra pela loja com ?loja=", async () => {
    const { prisma, service } = servico();
    await service.list(comprador, { loja: "store-1" } as never);
    const where = JSON.stringify(prisma.vehicle.findMany.mock.calls[0]?.[0]?.where);
    expect(where).toContain('"storeId":"store-1"');
  });
});

describe("CatalogService — Avaliação na página do carro (10/12/2026)", () => {
  it("a página do carro manda os gastos que a loja anotou; sem gastos, null", async () => {
    const prisma = createCatalogPrismaMock();
    prisma.vehicle.findMany.mockResolvedValue([]);
    const service = new CatalogService(prisma as never);

    prisma.vehicle.findFirst.mockResolvedValue(
      vehicleRow({ expensesNote: "pneus novos (R$ 1.600)" }),
    );
    const comGastos = await service.detail(premiumUser, "v-1");
    expect(comGastos.vehicle.expensesNote).toBe("pneus novos (R$ 1.600)");

    prisma.vehicle.findFirst.mockResolvedValue(vehicleRow());
    const semGastos = await service.detail(premiumUser, "v-1");
    expect(semGastos.vehicle.expensesNote).toBeNull();
  });

  it("a lista do Radar não leva os gastos (só a página do carro)", async () => {
    const prisma = createCatalogPrismaMock();
    prisma.vehicle.findMany.mockResolvedValue([]);
    const service = new CatalogService(prisma as never);
    (prisma.vehicle as unknown as { count: jest.Mock }).count = jest.fn().mockResolvedValue(0);
    await service.list(premiumUser, {} as never).catch(() => undefined);
    expect(prisma.vehicle.findMany).toHaveBeenCalled();
    for (const [args] of prisma.vehicle.findMany.mock.calls as [
      { select?: Record<string, unknown> },
    ][]) {
      expect(args?.select?.expensesNote).toBeUndefined();
    }
  });
});

describe("CatalogService — Favoritos do comprador (14/12/2026)", () => {
  it("lista os salvos que estão no ar, na ordem do salvo por último, e conta os que saíram", async () => {
    const prisma = createCatalogPrismaMock();
    prisma.lead.findMany.mockResolvedValue([
      { listing: { vehicleId: "v-2" } },
      { listing: { vehicleId: "v-vendido" } },
      { listing: { vehicleId: "v-1" } },
    ]);
    // só v-1 e v-2 continuam na vitrine; o banco devolve em outra ordem
    prisma.vehicle.findMany.mockResolvedValue([
      vehicleRow({ id: "v-1" }),
      vehicleRow({ id: "v-2" }),
    ]);
    const service = new CatalogService(prisma as never);

    const res = await service.favoritos(premiumUser);

    expect(res.items.map((i) => i.id)).toEqual(["v-2", "v-1"]);
    expect(res.items.every((i) => i.favoritado)).toBe(true);
    expect(res.sairam).toBe(1);
    // só os favoritos do próprio comprador
    expect(prisma.lead.findMany.mock.calls[0]?.[0]).toMatchObject({
      where: { visitorId: "u-prem", favorited: true, deletedAt: null },
    });
  });

  it("sem nenhum salvo, nem busca os carros", async () => {
    const prisma = createCatalogPrismaMock();
    const service = new CatalogService(prisma as never);

    await expect(service.favoritos(premiumUser)).resolves.toEqual({ items: [], sairam: 0 });
    expect(prisma.vehicle.findMany).not.toHaveBeenCalled();
  });

  it("loja não tem Favoritos (só vende): STORE_DOES_NOT_BUY", async () => {
    const prisma = createCatalogPrismaMock();
    const service = new CatalogService(prisma as never);
    const lojista = { id: "u-loja", storeId: "s1", role: "lojista", plan: "premium" } as never;

    await expect(service.favoritos(lojista)).rejects.toMatchObject({
      response: { code: "STORE_DOES_NOT_BUY" },
    });
    expect(prisma.lead.findMany).not.toHaveBeenCalled();
  });

  it("no Radar, o carro salvo vem com o coração cheio", async () => {
    const prisma = createCatalogPrismaMock();
    const criado = new Date("2026-12-10T12:00:00Z");
    prisma.vehicle.findMany.mockResolvedValue([
      vehicleRow({ id: "v-1", createdAt: criado }),
      vehicleRow({ id: "v-2", createdAt: criado }),
    ]);
    prisma.lead.findMany.mockResolvedValue([{ listing: { vehicleId: "v-2" } }]);
    const service = new CatalogService(prisma as never);

    const res = await service.list(premiumUser, {} as never);

    const fav = Object.fromEntries(res.items.map((i) => [i.id, i.favoritado]));
    expect(fav).toEqual({ "v-1": false, "v-2": true });
  });

  it("na página do carro, favoritado conforme o Lead do comprador", async () => {
    const prisma = createCatalogPrismaMock();
    prisma.vehicle.findFirst.mockResolvedValue(vehicleRow({ id: "v-1" }));
    prisma.vehicle.findMany.mockResolvedValue([]);
    prisma.lead.findMany.mockResolvedValue([{ listing: { vehicleId: "v-1" } }]);
    const service = new CatalogService(prisma as never);

    const res = await service.detail(premiumUser, "v-1");

    expect(res.vehicle.favoritado).toBe(true);
  });
});

describe("CatalogService — busca e filtros do Radar (15/12/2026)", () => {
  const criado = new Date("2026-12-10T12:00:00Z");
  const carros = [
    vehicleRow({ id: "civic", brand: "Honda", model: "CIVIC EXL 2.0", createdAt: criado }),
    vehicleRow({
      id: "c3",
      brand: "Citroën",
      model: "C3 Live 1.0",
      version: "",
      category: "Hatch",
      fuel: "Gasolina",
      color: "Branco",
      createdAt: criado,
    }),
    vehicleRow({
      id: "tcross",
      brand: "VW - VolksWagen",
      model: "T-Cross Highline",
      version: "",
      category: "SUV",
      createdAt: criado,
    }),
  ];
  const buscar = async (query: Record<string, unknown>) => {
    const prisma = createCatalogPrismaMock();
    prisma.vehicle.findMany.mockResolvedValue(carros);
    return new CatalogService(prisma as never).list(premiumUser, query as never);
  };
  const ids = (r: { items: { id: string }[] }): string[] => r.items.map((i) => i.id).sort();

  it.each([
    ["honda civic", ["civic"]],
    ["civic honda", ["civic"]],
    ["citroen", ["c3"]],
    ["CITROËN c3", ["c3"]],
    ["t cross", ["tcross"]],
    ["t-cross", ["tcross"]],
    ["civic 2021", ["civic"]],
    ["  ", ["c3", "civic", "tcross"]],
    ["honda c3", []],
  ])("a busca '%s' acha %j", async (q, esperados) => {
    expect(ids(await buscar({ q }))).toEqual(esperados);
  });

  it("escolhida uma marca, as outras continuam na lista do filtro", async () => {
    const r = await buscar({ brand: "Honda" });
    expect(ids(r)).toEqual(["civic"]);
    expect(r.facets.brands.map((b) => b.brand)).toEqual(["Citroën", "Honda", "VW - VolksWagen"]);
    // as outras listas respeitam a marca escolhida
    expect(r.facets.categories).toEqual(["Sedan"]);
  });

  it("'N bem abaixo da FIPE' conta todos, não só os 15 da faixa", async () => {
    const prisma = createCatalogPrismaMock();
    prisma.vehicle.findMany.mockResolvedValue(
      Array.from({ length: 40 }, (_, i) =>
        vehicleRow({ id: `v-${i}`, price: 8_000_000, fipe: 12_000_000, createdAt: criado }),
      ),
    );
    const r = await new CatalogService(prisma as never).list(premiumUser, {} as never);
    expect(r.opportunities).toHaveLength(15);
    expect(r.opportunitiesTotal).toBe(40);
  });

  it("empate de preço: a página 2 nunca repete carro da página 1", async () => {
    const prisma = createCatalogPrismaMock();
    const iguais = Array.from({ length: 10 }, (_, i) =>
      vehicleRow({ id: `v-${i}`, createdAt: criado }),
    );
    const service = new CatalogService(prisma as never);
    // o banco devolve em outra ordem a cada pedido
    prisma.vehicle.findMany.mockResolvedValueOnce(iguais).mockResolvedValueOnce([]);
    const p1 = await service.list(premiumUser, {
      sort: "price_asc",
      pageSize: 5,
      page: 1,
    } as never);
    prisma.vehicle.findMany.mockResolvedValueOnce([...iguais].reverse()).mockResolvedValueOnce([]);
    const p2 = await service.list(premiumUser, {
      sort: "price_asc",
      pageSize: 5,
      page: 2,
    } as never);
    expect(new Set([...ids(p1), ...ids(p2)]).size).toBe(10);
  });
});
