/**
 * EmployeesService — o gestor na equipe (11/12/2026): convida e remove funcionários; convidar gestor,
 * trocar o papel e mexer em gestor é só do dono.
 */
import { ForbiddenException, NotFoundException } from "@nestjs/common";

import { EmployeesService } from "./employees.service";

const dono = { id: "u-dono", name: "Dono", role: "lojista", storeId: "loja-1" } as never;
const gestor = { id: "u-gestor", name: "Gestor", role: "gestor", storeId: "loja-1" } as never;
const funcionario = { id: "u-func", name: "Func", role: "funcionario", storeId: "loja-1" } as never;

const pessoas: Record<string, Record<string, unknown>> = {
  "u-func": {
    id: "u-func",
    email: "f@x.com",
    name: "Func",
    role: "funcionario",
    status: "ACTIVE",
    storeId: "loja-1",
    deletedAt: null,
    createdAt: new Date(),
  },
  "u-gestor2": {
    id: "u-gestor2",
    email: "g@x.com",
    name: "Outro gestor",
    role: "gestor",
    status: "ACTIVE",
    storeId: "loja-1",
    deletedAt: null,
    createdAt: new Date(),
  },
  "u-dono": {
    id: "u-dono",
    email: "d@x.com",
    name: "Dono",
    role: "lojista",
    status: "ACTIVE",
    storeId: "loja-1",
    deletedAt: null,
    createdAt: new Date(),
  },
};

function servico() {
  const tx = {
    user: {
      create: jest.fn(async ({ data }) => ({ id: "u-novo", createdAt: new Date(), ...data })),
    },
    employeeInvite: {
      create: jest.fn(async ({ data }) => ({ id: "inv-1", usedAt: null, ...data })),
    },
  };
  const prisma = {
    user: {
      findMany: jest.fn().mockResolvedValue([]),
      findUnique: jest.fn(async ({ where }) => (where.id ? (pessoas[where.id] ?? null) : null)),
      update: jest.fn(async ({ where, data }) => ({ ...pessoas[where.id], ...data })),
    },
    store: { findUnique: jest.fn().mockResolvedValue({ name: "Loja 1" }) },
    session: { updateMany: jest.fn() },
    employeeInvite: { updateMany: jest.fn() },
    $transaction: jest.fn(async (arg: unknown) =>
      typeof arg === "function" ? (arg as (t: typeof tx) => unknown)(tx) : arg,
    ),
  };
  const email = { send: jest.fn().mockResolvedValue(undefined) };
  const config = { get: jest.fn().mockReturnValue("http://localhost:3412") };
  return {
    prisma,
    tx,
    email,
    service: new EmployeesService(prisma as never, config as never, email as never),
  };
}

async function codigo(p: Promise<unknown>): Promise<string | undefined> {
  try {
    await p;
    return undefined;
  } catch (e) {
    expect(e instanceof ForbiddenException || e instanceof NotFoundException).toBe(true);
    return ((e as ForbiddenException).getResponse() as { code?: string }).code;
  }
}

describe("EmployeesService — o gestor (11/12/2026)", () => {
  it("o gestor vê a equipe toda menos ele (o dono aparece); o funcionário não entra", async () => {
    const { prisma, service } = servico();
    await service.list(gestor);
    expect(prisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          storeId: "loja-1",
          role: { in: ["lojista", "gestor", "funcionario"] },
          id: { not: "u-gestor" },
        }),
      }),
    );
    expect(await codigo(service.list(funcionario))).toBe("STORE_ACCESS_DENIED");
  });

  it("o gestor convida funcionário; convidar gestor é só do dono", async () => {
    const { tx, service } = servico();
    await service.invite(gestor, "novo@x.com");
    expect(tx.user.create.mock.calls[0]?.[0].data.role).toBe("funcionario");

    expect(await codigo(service.invite(gestor, "outro@x.com", "gestor"))).toBe(
      "ONLY_OWNER_MANAGES_MANAGERS",
    );

    await service.invite(dono, "chefe@x.com", "gestor");
    expect(tx.user.create.mock.calls[1]?.[0].data.role).toBe("gestor");
  });

  it("o gestor remove funcionário, mas não outro gestor; ninguém remove o dono por aqui", async () => {
    const { prisma, service } = servico();
    await service.remove(gestor, "u-func");
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);

    expect(await codigo(service.remove(gestor, "u-gestor2"))).toBe("ONLY_OWNER_MANAGES_MANAGERS");
    expect(await codigo(service.remove(gestor, "u-dono"))).toBe("EMPLOYEE_NOT_FOUND");
    expect(await codigo(service.remove(dono, "u-dono"))).toBe("EMPLOYEE_NOT_FOUND");
  });

  it("trocar o papel: o dono promove e rebaixa; o gestor não", async () => {
    const { prisma, service } = servico();
    const promovido = await service.changeRole(dono, "u-func", "gestor");
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: "u-func" },
      data: { role: "gestor" },
    });
    expect(promovido.role).toBe("gestor");

    expect(await codigo(service.changeRole(gestor, "u-func", "gestor"))).toBe(
      "ONLY_OWNER_MANAGES_MANAGERS",
    );
    await service.changeRole(dono, "u-gestor2", "funcionario");
    expect(prisma.user.update).toHaveBeenLastCalledWith({
      where: { id: "u-gestor2" },
      data: { role: "funcionario" },
    });
  });

  it("o e-mail do convite de gestor diz que é como gestor", async () => {
    const { email, service } = servico();
    await service.invite(dono, "chefe@x.com", "gestor");
    expect(email.send.mock.calls[0]?.[0].subject).toContain("como gestor");
  });
});
