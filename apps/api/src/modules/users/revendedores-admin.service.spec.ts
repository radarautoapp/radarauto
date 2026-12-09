/**
 * Aba Revendedores do admin: a lista junta último acesso e interesses sem levar CPF, e o
 * ativar/inativar só mexe em revendedor (inativar derruba as sessões abertas).
 */
import { RevendedoresAdminService } from "./revendedores-admin.service";

function criar() {
  const tx = {
    user: { update: jest.fn(async ({ data }) => ({ id: "r1", active: data.active })) },
    session: { updateMany: jest.fn(async () => ({ count: 2 })) },
  };
  const prisma = {
    user: { findMany: jest.fn(), findFirst: jest.fn(), count: jest.fn(async () => 2) },
    session: { groupBy: jest.fn(async (): Promise<unknown[]> => []) },
    lead: { groupBy: jest.fn(async (): Promise<unknown[]> => []) },
    $transaction: jest.fn(async (fn: (t: typeof tx) => unknown) => fn(tx)),
  };
  return { prisma, tx, service: new RevendedoresAdminService(prisma as never) };
}

describe("RevendedoresAdminService.listar", () => {
  it("só revendedor, sem CPF, com último acesso e interesses", async () => {
    const { prisma, service } = criar();
    const quando = new Date("2026-12-08T12:00:00Z");
    prisma.user.findMany.mockResolvedValue([
      {
        id: "r1",
        name: "Ana",
        email: "ana@x.com",
        phone: "43999990000",
        active: true,
        createdAt: quando,
      },
      { id: "r2", name: "Bia", email: "bia@x.com", phone: null, active: false, createdAt: quando },
    ]);
    prisma.session.groupBy.mockResolvedValue([{ userId: "r1", _max: { lastSeenAt: quando } }]);
    prisma.lead.groupBy.mockResolvedValue([{ visitorId: "r1", _count: { _all: 4 } }]);

    const res = await service.listar({ page: 1 });

    const busca = prisma.user.findMany.mock.calls[0][0];
    expect(busca.where).toEqual({ role: "revendedor", deletedAt: null });
    expect(busca).toMatchObject({ skip: 0, take: 20 });
    expect(busca.select).not.toHaveProperty("cpf");
    expect(busca.select).not.toHaveProperty("passwordHash");
    expect(res.revendedores).toEqual([
      expect.objectContaining({ id: "r1", ultimoAcesso: quando, interesses: 4 }),
      expect.objectContaining({ id: "r2", ultimoAcesso: null, interesses: 0, active: false }),
    ]);
    expect(res).toMatchObject({
      total: 2,
      totalPages: 1,
      contagem: { todos: 2, ativos: 2, inativos: 0 },
    });
  });

  it("sem revendedor não consulta mais nada", async () => {
    const { prisma, service } = criar();
    prisma.user.findMany.mockResolvedValue([]);

    expect((await service.listar()).revendedores).toEqual([]);
    expect(prisma.session.groupBy).not.toHaveBeenCalled();
  });

  it("busca por nome ou e-mail e filtro Inativos", async () => {
    const { prisma, service } = criar();
    prisma.user.findMany.mockResolvedValue([]);

    await service.listar({ q: "ana", filtro: "inativos" });

    expect(prisma.user.findMany.mock.calls[0][0].where).toEqual({
      role: "revendedor",
      deletedAt: null,
      active: false,
      OR: [
        { name: { contains: "ana", mode: "insensitive" } },
        { email: { contains: "ana", mode: "insensitive" } },
      ],
    });
  });
});

describe("RevendedoresAdminService.definirAtivo", () => {
  it("conta que não é de revendedor não muda", async () => {
    const { prisma, tx, service } = criar();
    prisma.user.findFirst.mockResolvedValue(null);

    await expect(service.definirAtivo("lojista-1", false)).rejects.toMatchObject({
      response: { code: "REVENDEDOR_NOT_FOUND" },
    });
    expect(prisma.user.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "lojista-1", role: "revendedor", deletedAt: null } }),
    );
    expect(tx.user.update).not.toHaveBeenCalled();
  });

  it("inativar derruba as sessões abertas", async () => {
    const { prisma, tx, service } = criar();
    prisma.user.findFirst.mockResolvedValue({ id: "r1" });

    expect(await service.definirAtivo("r1", false)).toEqual({ id: "r1", active: false });
    expect(tx.session.updateMany).toHaveBeenCalledWith({
      where: { userId: "r1", revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
  });

  it("ativar não mexe nas sessões", async () => {
    const { prisma, tx, service } = criar();
    prisma.user.findFirst.mockResolvedValue({ id: "r1" });

    expect(await service.definirAtivo("r1", true)).toEqual({ id: "r1", active: true });
    expect(tx.session.updateMany).not.toHaveBeenCalled();
  });
});
