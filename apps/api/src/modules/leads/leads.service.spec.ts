/**
 * LeadsService — testes do gating Premium (Engine de Leads é exclusivo Premium).
 *
 * O acesso vale para toda a loja: o gating olha o plano do LOJISTA DONO, não o
 * do usuário que chama (o gestor é sempre free, mas herda o acesso da
 * loja). Estes testes travam esse comportamento contra regressão.
 *
 * Só o dono e o gestor abrem as Visitas; o negociador (funcionario) recebe NOT_ALLOWED (14/12/2026).
 * O telefone vai pros quentes e mornos e pra quem tentou contato; o frio fica sem (14/12/2026).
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
  plan: "free",
} as never;
const gestorPremiumStore = {
  id: "u-5",
  storeId: "store-2",
  role: "gestor",
  plan: "free", // o gestor é sempre free, mas a loja é premium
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

  it("gestor de loja premium → acessa (herda o plano da loja)", async () => {
    // o owner lookup encontra o lojista premium da mesma loja
    prisma.storeMember.findFirst.mockResolvedValue({ user: { plan: "premium" } });
    const res = await service.listForStore(gestorPremiumStore);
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

describe("LeadsService — preço do carro na lista de interessados", () => {
  it("o dono e o gestor recebem o preço de venda", async () => {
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

    const doGestor = await service.listForStore(gestorPremiumStore);
    const doDono = await service.listForStore(lojistaPremiumStore);

    expect(doGestor.items[0]?.price).toBe(6_890_000);
    expect(doDono.items[0]?.price).toBe(6_890_000);
  });
});

describe("LeadsService — o negociador não abre as Visitas (14/12/2026)", () => {
  afterEach(() => {
    PAYWALL.ligado = false;
  });

  it.each([true, false])(
    "negociador recebe NOT_ALLOWED sem buscar nada (cobrança ligada: %s)",
    async (ligada) => {
      PAYWALL.ligado = ligada;
      const prisma = createLeadsPrismaMock();
      const service = new LeadsService(prisma as never);

      await expect(service.listForStore(funcionarioPremiumStore)).rejects.toMatchObject({
        response: { code: "NOT_ALLOWED" },
      });
      expect(prisma.vehicle.findMany).not.toHaveBeenCalled();
      expect(prisma.storeMember.findFirst).not.toHaveBeenCalled();
    },
  );

  it("o dono e o gestor veem a loja toda", async () => {
    const prisma = createLeadsPrismaMock();
    const service = new LeadsService(prisma as never);

    await service.listForStore(gestorPremiumStore);
    expect(prisma.vehicle.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        // loja inativa não recebe os contatos (15/12/2026)
        where: {
          storeId: "store-2",
          deletedAt: null,
          store: { is: { sellingStatus: "APPROVED" } },
        },
      }),
    );

    await service.listForStore(lojistaPremiumStore);
    expect(prisma.vehicle.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        // loja inativa não recebe os contatos (15/12/2026)
        where: {
          storeId: "store-2",
          deletedAt: null,
          store: { is: { sellingStatus: "APPROVED" } },
        },
      }),
    );
  });
});

describe("LeadsService — telefone dos quentes e mornos (14/12/2026)", () => {
  const lead = (id: string, score: string, contato = false) => ({
    id: `lead-${id}`,
    visitorId: id,
    name: `Pessoa ${id}`,
    score,
    clicks: 1,
    avgTimeSeconds: 10,
    favorited: false,
    whatsappClicked: contato,
    telegramClicked: false,
    lastSeen: new Date(),
  });

  it("quente e morno vêm com o telefone; o frio, sem", async () => {
    const prisma = createLeadsPrismaMock();
    prisma.vehicle.findMany.mockResolvedValue([
      {
        id: "v-1",
        brand: "Volkswagen",
        model: "Polo",
        version: "1.0 TSI",
        year: 2023,
        photos: [],
        price: 6_890_000,
        listing: {
          id: "l-1",
          leads: [lead("quente", "HOT"), lead("morno", "WARM"), lead("frio", "COLD")],
        },
      },
    ]);
    prisma.user.findMany.mockImplementation(({ where }: { where: { id: { in: string[] } } }) =>
      Promise.resolve(where.id.in.map((id) => ({ id, phone: `tel-${id}` }))),
    );
    const service = new LeadsService(prisma as never);

    const res = await service.listForStore(lojistaPremiumStore);
    const telefone = (nome: string) =>
      res.items[0]?.leads.find((l) => l.name === `Pessoa ${nome}`)?.phone;

    expect(telefone("quente")).toBe("tel-quente");
    expect(telefone("morno")).toBe("tel-morno");
    expect(telefone("frio")).toBeNull();
    // o telefone do frio nem é buscado
    const buscados = (
      prisma.user.findMany.mock.calls[0]?.[0] as { where: { id: { in: string[] } } }
    ).where.id.in;
    expect(buscados.sort()).toEqual(["morno", "quente"]);
  });
});

describe("LeadsService.listForStore — o negociador de cada carro (filtro das Visitas)", () => {
  it("cada carro traz quem cadastrou; sem anúncio, null", async () => {
    const prisma = createLeadsPrismaMock();
    prisma.vehicle.findMany.mockResolvedValue([
      {
        id: "v-1",
        brand: "Volkswagen",
        model: "Polo",
        version: "1.0 TSI",
        year: 2023,
        photos: [],
        price: 6_890_000,
        listing: { id: "l-1", createdBy: { id: "u-neg", name: "Maria Negociadora" }, leads: [] },
      },
      {
        id: "v-2",
        brand: "Fiat",
        model: "Argo",
        version: "1.0",
        year: 2022,
        photos: [],
        price: 5_500_000,
        listing: null,
      },
    ]);
    const service = new LeadsService(prisma as never);

    const res = await service.listForStore(lojistaPremiumStore);

    expect(res.items[0]?.negociador).toEqual({ id: "u-neg", name: "Maria Negociadora" });
    expect(res.items[1]?.negociador).toBeNull();
    // a busca pede quem cadastrou o anúncio
    const select = (
      prisma.vehicle.findMany.mock.calls[0]?.[0] as {
        select: { listing: { select: Record<string, unknown> } };
      }
    ).select.listing.select;
    expect(select.createdBy).toEqual({ select: { id: true, name: true } });
  });
});

describe("LeadsService.track — favorito (14/12/2026)", () => {
  function servico(leadExistente: Record<string, unknown> | null) {
    const prisma = {
      listing: {
        findFirst: jest.fn().mockResolvedValue({ id: "l1", createdById: "u-dono" }),
        update: jest.fn().mockResolvedValue(undefined),
      },
      lead: {
        findFirst: jest.fn().mockResolvedValue(leadExistente),
        create: jest.fn().mockResolvedValue(undefined),
        update: jest.fn().mockResolvedValue(undefined),
      },
      $executeRaw: jest.fn().mockResolvedValue(1),
      $transaction: jest.fn(),
    };
    prisma.$transaction.mockImplementation(async (fn: (t: unknown) => unknown) => fn(prisma));
    return { prisma, service: new LeadsService(prisma as never) };
  }
  const leadBase = {
    id: "lead-1",
    clicks: 2,
    avgTimeSeconds: 30,
    favorited: false,
    whatsappClicked: false,
    telegramClicked: false,
    lastSeen: new Date(),
  };

  it("salvar grava favorited e soma 1 no contador do anúncio", async () => {
    const { prisma, service } = servico(leadBase);

    await service.track(semLoja, "v1", { type: "favorite", value: true });

    expect(prisma.lead.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ favorited: true }) }),
    );
    expect(prisma.listing.update).toHaveBeenCalledWith({
      where: { id: "l1" },
      data: { favorites: { increment: 1 } },
    });
  });

  it("tirar dos favoritos desconta 1", async () => {
    const { prisma, service } = servico({ ...leadBase, favorited: true });

    await service.track(semLoja, "v1", { type: "favorite", value: false });

    expect(prisma.listing.update).toHaveBeenCalledWith({
      where: { id: "l1" },
      data: { favorites: { increment: -1 } },
    });
  });

  it("salvar de novo o que já está salvo não conta dobrado", async () => {
    const { prisma, service } = servico({ ...leadBase, favorited: true });

    await service.track(semLoja, "v1", { type: "favorite", value: true });

    expect(prisma.listing.update).not.toHaveBeenCalled();
  });

  it("primeiro contato já salvando: cria o lead favoritado e conta 1", async () => {
    const { prisma, service } = servico(null);

    await service.track(semLoja, "v1", { type: "favorite", value: true });

    expect(prisma.lead.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ favorited: true }) }),
    );
    expect(prisma.listing.update).toHaveBeenCalledTimes(1);
  });

  it("lê o interessado depois da trava: dois eventos juntos não gravam um por cima do outro", async () => {
    const { prisma, service } = servico(leadBase);

    await service.track(semLoja, "v1", { type: "contact", channel: "whatsapp" });

    const trava = prisma.$executeRaw.mock.invocationCallOrder[0]!;
    const leitura = prisma.lead.findFirst.mock.invocationCallOrder[0]!;
    expect(trava).toBeLessThan(leitura);
    expect(prisma.lead.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ whatsappClicked: true }) }),
    );
  });

  it("o tempo de um envio para em 30 minutos", async () => {
    const { prisma, service } = servico(leadBase);

    await service.track(semLoja, "v1", { type: "time", seconds: 999_999 });

    expect(prisma.lead.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ avgTimeSeconds: 30 + 1800 }) }),
    );
  });
});
