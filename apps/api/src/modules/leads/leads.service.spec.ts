/**
 * LeadsService — testes do gating Premium (Engine de Leads é exclusivo Premium).
 *
 * O acesso vale para toda a loja: o gating olha o plano do LOJISTA DONO, não o
 * do usuário que chama (um funcionário é sempre free, mas herda o acesso da
 * loja). Estes testes travam esse comportamento contra regressão.
 *
 * A cobrança está desligada desde 09/12/2026 (common/paywall.ts: liberado pra todos): os testes da
 * trava ligam a chave; o bloco "cobrança desligada" garante que toda loja acessa.
 */
import { PAYWALL } from "../../common/paywall";

import { LeadsService } from "./leads.service";

type AnyMock = jest.Mock;

interface LeadsPrismaMock {
  vehicle: { findMany: AnyMock };
  user: { findFirst: AnyMock; findMany: AnyMock };
  storeMember: { findFirst: AnyMock };
}

function createLeadsPrismaMock(): LeadsPrismaMock {
  return {
    vehicle: { findMany: jest.fn().mockResolvedValue([]) },
    user: { findFirst: jest.fn(), findMany: jest.fn().mockResolvedValue([]) },
    storeMember: { findFirst: jest.fn() },
  };
}

const lojistaFreeStore = { id: "u-1", storeId: "store-1", role: "lojista", plan: "free" } as never;
const lojistaPremiumStore = {
  id: "u-2",
  storeId: "store-2",
  role: "lojista",
  plan: "premium",
} as never;
const funcionarioPremiumStore = {
  id: "u-3",
  storeId: "store-2",
  role: "funcionario",
  plan: "free", // funcionário é sempre free, mas a loja é premium
} as never;
const semLoja = { id: "u-4", storeId: null, role: "revendedor", plan: "premium" } as never;

describe("LeadsService — gating Premium", () => {
  let prisma: LeadsPrismaMock;
  let service: LeadsService;

  // a trava continua testada com a cobrança ligada
  beforeAll(() => {
    PAYWALL.ligado = true;
  });
  afterAll(() => {
    PAYWALL.ligado = false;
  });

  beforeEach(() => {
    prisma = createLeadsPrismaMock();
    service = new LeadsService(prisma as never);
  });

  it("sem loja → NO_STORE", async () => {
    await expect(service.listForStore(semLoja)).rejects.toMatchObject({
      response: { code: "NO_STORE" },
    });
  });

  it("dono da loja é free → PREMIUM_REQUIRED", async () => {
    // owner lookup retorna lojista free
    prisma.storeMember.findFirst.mockResolvedValue({ user: { plan: "free" } });
    await expect(service.listForStore(lojistaFreeStore)).rejects.toMatchObject({
      response: { code: "PREMIUM_REQUIRED" },
    });
  });

  it("lojista premium → acessa (sem lançar)", async () => {
    prisma.storeMember.findFirst.mockResolvedValue({ user: { plan: "premium" } });
    const res = await service.listForStore(lojistaPremiumStore);
    expect(res).toBeDefined();
  });

  it("funcionário de loja premium → acessa (herda o plano da loja)", async () => {
    // o owner lookup encontra o lojista premium da mesma loja
    prisma.storeMember.findFirst.mockResolvedValue({ user: { plan: "premium" } });
    const res = await service.listForStore(funcionarioPremiumStore);
    expect(res).toBeDefined();
    // confirma que o gating consultou o DONO (lojista) da loja, não o próprio user
    expect(prisma.storeMember.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ storeId: "store-2", role: "lojista" }),
      }),
    );
  });
});

describe("LeadsService — cobrança desligada (liberado pra todos, 09/12/2026)", () => {
  let prisma: LeadsPrismaMock;
  let service: LeadsService;

  beforeEach(() => {
    PAYWALL.ligado = false;
    prisma = createLeadsPrismaMock();
    service = new LeadsService(prisma as never);
  });

  it("loja com dono free acessa, sem nem consultar o plano", async () => {
    const res = await service.listForStore(lojistaFreeStore);
    expect(res).toBeDefined();
    expect(prisma.storeMember.findFirst).not.toHaveBeenCalled();
  });

  it("sem loja continua NO_STORE", async () => {
    await expect(service.listForStore(semLoja)).rejects.toMatchObject({
      response: { code: "NO_STORE" },
    });
  });
});

describe("LeadsService.track — só o revendedor vira interessado (loja só vende)", () => {
  function servicoComAnuncio() {
    const prisma = {
      listing: { findFirst: jest.fn().mockResolvedValue({ id: "l1", createdById: "u-dono" }) },
      lead: { findFirst: jest.fn().mockResolvedValue(null) },
    };
    return { prisma, service: new LeadsService(prisma as never) };
  }

  it.each(["lojista", "funcionario"])(
    "%s recebe STORE_DOES_NOT_BUY e nada é gravado",
    async (role) => {
      const { prisma, service } = servicoComAnuncio();
      const loja = { id: "u-loja", storeId: "s1", role, plan: "free" } as never;

      await expect(service.track(loja, "v1", { type: "view" })).rejects.toMatchObject({
        response: { code: "STORE_DOES_NOT_BUY" },
      });
      expect(prisma.listing.findFirst).not.toHaveBeenCalled();
    },
  );

  it("admin olhando a vitrine não vira interessado", async () => {
    const { prisma, service } = servicoComAnuncio();
    const admin = { id: "u-admin", storeId: null, role: "admin", plan: "free" } as never;

    await expect(service.track(admin, "v1", { type: "view" })).resolves.toBeUndefined();
    expect(prisma.listing.findFirst).not.toHaveBeenCalled();
  });

  it("revendedor segue contando como interessado", async () => {
    const { prisma, service } = servicoComAnuncio();

    await service.track(semLoja, "v1", { type: "view" }).catch(() => undefined);
    expect(prisma.listing.findFirst).toHaveBeenCalled();
  });
});

describe("LeadsService — preço do carro na lista de interessados (10/12/2026)", () => {
  it("o funcionário recebe o preço do cliente; o dono, o de venda", async () => {
    const prisma = createLeadsPrismaMock();
    prisma.storeMember.findFirst.mockResolvedValue({ user: { plan: "premium" } });
    prisma.vehicle.findMany.mockResolvedValue([
      {
        id: "v-1",
        brand: "Volkswagen",
        model: "Polo",
        version: "1.0 TSI",
        year: 2023,
        photos: [],
        price: 6_890_000,
        clientPrice: 6_000_000,
        listing: { id: "l-1", leads: [] },
      },
    ]);
    const service = new LeadsService(prisma as never);

    const doFuncionario = await service.listForStore(funcionarioPremiumStore);
    const doDono = await service.listForStore(lojistaPremiumStore);

    expect(doFuncionario.items[0]?.price).toBe(6_000_000);
    expect(doDono.items[0]?.price).toBe(6_890_000);
  });
});

describe("LeadsService — funcionário só vê os carros que ele cadastrou (10/12/2026)", () => {
  it("a busca do funcionário filtra por quem cadastrou; a do lojista pega a loja toda", async () => {
    const prisma = createLeadsPrismaMock();
    const service = new LeadsService(prisma as never);

    await service.listForStore(funcionarioPremiumStore);
    expect(prisma.vehicle.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: { storeId: "store-2", deletedAt: null, listing: { createdById: "u-3" } },
      }),
    );

    await service.listForStore(lojistaPremiumStore);
    expect(prisma.vehicle.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({ where: { storeId: "store-2", deletedAt: null } }),
    );
  });
});
