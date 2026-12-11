/**
 * AuthService — várias unidades (11/12/2026): cada aparelho guarda a unidade escolhida; o validateSession
 * devolve a pessoa com o storeId e o papel dessa unidade; trocar só pra unidade em que a pessoa está.
 */
import { ConflictException, ForbiddenException, NotFoundException } from "@nestjs/common";

import { createPrismaMock, PrismaMock } from "../../test-helpers/prisma.mock";
import { AuthService } from "./auth.service";

const ana = {
  id: "u-ana",
  email: "ana@x.com",
  role: "gestor",
  storeId: "loja-1",
  active: true,
  deletedAt: null,
  passwordHash: "hash",
};

function sessao(storeId: string | null) {
  return {
    id: "s-1",
    userId: "u-ana",
    revokedAt: null,
    expiresAt: new Date(Date.now() + 86_400_000),
    storeId,
    user: { ...ana },
  };
}

describe("AuthService — unidade do aparelho (11/12/2026)", () => {
  let prisma: PrismaMock;
  let service: AuthService;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new AuthService(prisma as never, {} as never, {} as never, {} as never, {} as never);
  });

  it("aparelho na unidade de casa: não consulta vínculo e devolve como está", async () => {
    prisma.session.findUnique.mockResolvedValue(sessao("loja-1"));
    const u = await service.validateSession("u-ana", "s-1");
    expect(u.storeId).toBe("loja-1");
    expect(prisma.storeMember.findFirst).not.toHaveBeenCalled();
    expect(u).not.toHaveProperty("passwordHash");
  });

  it("aparelho noutra unidade: storeId e papel daquela unidade", async () => {
    prisma.session.findUnique.mockResolvedValue(sessao("loja-2"));
    prisma.storeMember.findFirst.mockResolvedValue({ storeId: "loja-2", role: "lojista" });
    const u = await service.validateSession("u-ana", "s-1");
    expect(u.storeId).toBe("loja-2");
    expect(u.role).toBe("lojista");
  });

  it("vínculo que não existe mais (tirado da equipe): volta pra unidade de casa", async () => {
    prisma.session.findUnique.mockResolvedValue(sessao("loja-2"));
    prisma.storeMember.findFirst.mockResolvedValue(null);
    const u = await service.validateSession("u-ana", "s-1");
    expect(u.storeId).toBe("loja-1");
    expect(u.role).toBe("gestor");
  });

  it("trocar: só pra unidade em que está; grava no aparelho e vira a de casa", async () => {
    prisma.storeMember.findFirst.mockResolvedValueOnce(null);
    await expect(service.trocarUnidade("u-ana", "s-1", "loja-9")).rejects.toBeInstanceOf(
      NotFoundException,
    );

    prisma.storeMember.findFirst.mockResolvedValueOnce({ storeId: "loja-2", role: "lojista" });
    prisma.$transaction.mockImplementation(async () => [
      null,
      { ...ana, storeId: "loja-2", role: "lojista" },
    ]);
    const u = await service.trocarUnidade("u-ana", "s-1", "loja-2");
    expect(prisma.session.update).toHaveBeenCalledWith({
      where: { id: "s-1" },
      data: { storeId: "loja-2" },
    });
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: "u-ana" },
      data: { storeId: "loja-2", role: "lojista" },
    });
    expect(u.storeId).toBe("loja-2");
  });

  it("a lista de unidades marca a aberta neste aparelho", async () => {
    prisma.storeMember.findMany.mockResolvedValue([
      {
        role: "gestor",
        store: {
          id: "loja-1",
          name: "Joinville",
          initials: "JV",
          logoUrl: null,
          city: "Joinville",
          state: "SC",
        },
      },
      {
        role: "lojista",
        store: {
          id: "loja-2",
          name: "Itajaí",
          initials: "IT",
          logoUrl: null,
          city: "Itajaí",
          state: "SC",
        },
      },
    ]);
    const lista = await service.unidades({ ...ana } as never);
    expect(lista.map((u) => [u.nome, u.papel, u.ativa])).toEqual([
      ["Joinville", "gestor", true],
      ["Itajaí", "lojista", false],
    ]);
  });
});

describe("AuthService — unidade nova pra quem já é dono ou gestor (11/12/2026)", () => {
  let prisma: PrismaMock;
  let service: AuthService;
  const cnpj = { lookup: jest.fn() };
  const convites = { conferir: jest.fn(), usar: jest.fn() };
  const consulta = {
    status: "ATIVA",
    mainActivityCode: "4511-1/01", // comércio de automóveis
    secondaryActivityCodes: [],
    tradeName: "Nova Unidade",
    legalName: "NOVA UNIDADE LTDA",
    phone: null,
    email: null,
    city: "Itajaí",
    state: "sc",
    openedAt: "2015-03-02",
  };

  beforeEach(() => {
    jest.clearAllMocks();
    prisma = createPrismaMock();
    service = new AuthService(
      prisma as never,
      {} as never,
      cnpj as never,
      {} as never,
      convites as never,
    );
    convites.conferir.mockResolvedValue({ id: "conv-1", email: "ana@x.com" });
    cnpj.lookup.mockResolvedValue(consulta);
    prisma.store.findUnique.mockResolvedValue(null);
    prisma.store.create.mockResolvedValue({ id: "loja-nova" });
    // o cadastro roda numa transação (função); a troca de unidade, noutra (lista)
    prisma.$transaction.mockImplementation(async (arg: unknown) =>
      typeof arg === "function"
        ? (arg as (tx: PrismaMock) => unknown)(prisma)
        : [null, { ...ana, storeId: "loja-nova", role: "lojista" }],
    );
  });

  it("convite de outro e-mail não vale", async () => {
    convites.conferir.mockResolvedValue({ id: "conv-1", email: "outra@x.com" });
    await expect(
      service.registrarNovaUnidade({ ...ana } as never, "s-1", {
        inviteToken: "t",
        cnpj: "11444777000161",
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.store.create).not.toHaveBeenCalled();
  });

  it("negociador não abre unidade (fica numa só)", async () => {
    await expect(
      service.registrarNovaUnidade({ ...ana, role: "funcionario" } as never, "s-1", {
        inviteToken: "t",
        cnpj: "11444777000161",
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it("CNPJ já cadastrado não entra", async () => {
    prisma.store.findUnique.mockResolvedValue({ id: "outra" });
    await expect(
      service.registrarNovaUnidade({ ...ana } as never, "s-1", {
        inviteToken: "t",
        cnpj: "11444777000161",
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it("dá certo: usa o convite, cria a loja liberada, a pessoa vira dona dela e o aparelho abre nela", async () => {
    prisma.storeMember.findFirst.mockResolvedValue({ storeId: "loja-nova", role: "lojista" });
    const u = await service.registrarNovaUnidade({ ...ana } as never, "s-1", {
      inviteToken: "t",
      cnpj: "11.444.777/0001-61",
    });
    expect(convites.usar).toHaveBeenCalledWith("conv-1", prisma);
    expect(prisma.store.create.mock.calls[0]?.[0].data).toMatchObject({
      sellingStatus: "APPROVED",
      name: "Nova Unidade",
      cnpj: "11444777000161",
      city: "Itajaí",
      state: "SC",
    });
    expect(prisma.storeMember.create.mock.calls[0]?.[0].data).toMatchObject({
      userId: "u-ana",
      storeId: "loja-nova",
      role: "lojista",
      status: "ACTIVE",
    });
    expect(prisma.session.update).toHaveBeenCalledWith({
      where: { id: "s-1" },
      data: { storeId: "loja-nova" },
    });
    expect(u.storeId).toBe("loja-nova");
    expect(u.role).toBe("lojista");
  });
});
