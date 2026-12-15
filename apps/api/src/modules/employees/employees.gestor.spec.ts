/**
 * EmployeesService — a equipe pelos vínculos (11/12/2026): o gestor convida e remove negociadores; gestor
 * é só com o dono; quem já é dono ou gestor pode ser convidado (como gestor) pra outra unidade e aceita
 * logado; tirar alguém que tem outras unidades tira só desta.
 */
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";

import { EmployeesService } from "./employees.service";

const dono = { id: "u-dono", name: "Dono", role: "lojista", storeId: "loja-1" } as never;
const gestor = { id: "u-gestor", name: "Gestor", role: "gestor", storeId: "loja-1" } as never;
const negociador = { id: "u-func", name: "Func", role: "funcionario", storeId: "loja-1" } as never;

type Linha = Record<string, unknown>;
const pessoa = (id: string, role: string, extra: Linha = {}): Linha => ({
  id,
  email: `${id}@x.com`,
  name: id,
  role,
  status: "ACTIVE",
  passwordHash: "hash",
  storeId: "loja-1",
  deletedAt: null,
  createdAt: new Date(),
  ...extra,
});
const vinculo = (userId: string, storeId: string, role: string, extra: Linha = {}): Linha => ({
  id: `m-${userId}-${storeId}`,
  userId,
  storeId,
  role,
  status: "ACTIVE",
  deletedAt: null,
  createdAt: new Date(),
  ...extra,
});

function servico(opcoes: { pessoas?: Linha[]; vinculos?: Linha[] } = {}) {
  const pessoas = opcoes.pessoas ?? [
    pessoa("u-func", "funcionario"),
    pessoa("u-gestor2", "gestor"),
    pessoa("u-dono", "lojista"),
  ];
  const vinculos = opcoes.vinculos ?? [
    vinculo("u-func", "loja-1", "funcionario"),
    vinculo("u-gestor2", "loja-1", "gestor"),
    vinculo("u-dono", "loja-1", "lojista"),
  ];
  const acharPessoa = (id: string): Linha | null => pessoas.find((p) => p.id === id) ?? null;
  const acharVinculos = jest.fn(async ({ where }) =>
    vinculos.filter(
      (v) => v.userId === where.userId && !v.deletedAt && (!where.id || v.id !== where.id.not),
    ),
  );
  const tx = {
    user: {
      create: jest.fn(async ({ data }) => ({ id: "u-novo", createdAt: new Date(), ...data })),
      update: jest.fn(async ({ where, data }) => ({ ...acharPessoa(where.id), ...data })),
    },
    storeMember: {
      findMany: acharVinculos,
      create: jest.fn(async ({ data }) => ({
        id: "m-novo",
        createdAt: new Date(),
        deletedAt: null,
        ...data,
      })),
      update: jest.fn(async ({ where, data }) => ({
        ...vinculos.find((v) => v.id === where.id),
        ...data,
      })),
    },
    employeeInvite: {
      create: jest.fn(async ({ data }) => ({ id: "inv-1", usedAt: null, ...data })),
      updateMany: jest.fn(),
    },
    session: { updateMany: jest.fn() },
  };
  const prisma = {
    user: {
      findUnique: jest.fn(async ({ where }) =>
        where.email
          ? (pessoas.find((p) => p.email === where.email) ?? null)
          : acharPessoa(where.id),
      ),
      update: tx.user.update,
    },
    storeMember: {
      findMany: acharVinculos,
      findUnique: jest.fn(async ({ where, include }) => {
        const v = vinculos.find(
          (x) =>
            x.userId === where.userId_storeId.userId && x.storeId === where.userId_storeId.storeId,
        );
        if (!v) return null;
        return include?.user ? { ...v, user: acharPessoa(v.userId as string) } : v;
      }),
      count: jest.fn(
        async ({ where }) =>
          vinculos.filter(
            (v) => v.userId === where.userId && !v.deletedAt && v.storeId !== where.storeId.not,
          ).length,
      ),
      update: tx.storeMember.update,
      updateMany: jest.fn(),
    },
    employeeInvite: {
      findUnique: jest.fn(),
      updateMany: tx.employeeInvite.updateMany,
      create: tx.employeeInvite.create,
      update: jest.fn(),
    },
    session: { updateMany: tx.session.updateMany, update: jest.fn() },
    store: { findUnique: jest.fn().mockResolvedValue({ name: "Loja 1" }) },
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
    config,
    service: new EmployeesService(prisma as never, config as never, email as never),
  };
}

async function codigo(p: Promise<unknown>): Promise<string | undefined> {
  try {
    await p;
    return undefined;
  } catch (e) {
    expect(
      e instanceof ForbiddenException ||
        e instanceof NotFoundException ||
        e instanceof ConflictException ||
        e instanceof BadRequestException,
    ).toBe(true);
    return ((e as ForbiddenException).getResponse() as { code?: string }).code;
  }
}

describe("EmployeesService — a equipe da unidade (11/12/2026)", () => {
  it("a lista são os vínculos da unidade menos quem pede; o negociador não entra", async () => {
    const { prisma, service } = servico();
    const findMany = jest.fn().mockResolvedValue([]);
    (prisma.storeMember as unknown as { findMany: jest.Mock }).findMany = findMany;
    await service.list(gestor);
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          storeId: "loja-1",
          userId: { not: "u-gestor" },
          deletedAt: null,
        }),
      }),
    );
    expect(await codigo(service.list(negociador))).toBe("STORE_ACCESS_DENIED");
  });

  it("e-mail novo: cria a pessoa e o vínculo pendente; gestor só o dono convida", async () => {
    const { tx, service } = servico();
    await service.invite(gestor, "novo@x.com");
    expect(tx.user.create.mock.calls[0]?.[0].data.role).toBe("funcionario");
    expect(tx.storeMember.create.mock.calls[0]?.[0].data).toMatchObject({
      storeId: "loja-1",
      role: "funcionario",
      status: "PENDING",
    });
    expect(tx.employeeInvite.create.mock.calls[0]?.[0].data.storeId).toBe("loja-1");

    expect(await codigo(service.invite(gestor, "outro@x.com", "gestor"))).toBe(
      "ONLY_OWNER_MANAGES_MANAGERS",
    );
    await service.invite(dono, "chefe@x.com", "gestor");
    expect(tx.user.create.mock.calls[1]?.[0].data.role).toBe("gestor");
  });

  it("quem já é gestor noutra unidade é convidado como gestor (vínculo pendente e o e-mail de quem tem conta)", async () => {
    const ana = pessoa("u-ana", "gestor", { storeId: "loja-2" });
    const { tx, email, service } = servico({
      pessoas: [ana],
      vinculos: [vinculo("u-ana", "loja-2", "gestor")],
    });
    const res = await service.invite(dono, "u-ana@x.com", "gestor");
    expect(tx.user.create).not.toHaveBeenCalled();
    expect(tx.storeMember.create.mock.calls[0]?.[0].data).toMatchObject({
      userId: "u-ana",
      storeId: "loja-1",
      role: "gestor",
      status: "PENDING",
    });
    expect(res.status).toBe("PENDING_ACTIVATION");
    expect(email.send.mock.calls[0]?.[0].text).toContain("Você já tem conta");
  });

  it("com conta (14/12/2026): negociador e gestor de outra unidade entram como negociador ou gestor; quem já está aqui e admin não", async () => {
    const { tx, service } = servico({
      pessoas: [
        pessoa("u-ana", "gestor", { storeId: "loja-2" }),
        pessoa("u-beto", "funcionario", { storeId: "loja-2" }),
        pessoa("u-func", "funcionario"),
        pessoa("u-adm", "admin", { storeId: null }),
      ],
      vinculos: [
        vinculo("u-ana", "loja-2", "gestor"),
        vinculo("u-beto", "loja-2", "funcionario"),
        vinculo("u-func", "loja-1", "funcionario"),
      ],
    });
    await service.invite(dono, "u-beto@x.com", "funcionario");
    expect(tx.storeMember.create.mock.calls[0]?.[0].data).toMatchObject({
      userId: "u-beto",
      storeId: "loja-1",
      role: "funcionario",
      status: "PENDING",
    });
    await service.invite(dono, "u-ana@x.com", "funcionario");
    expect(tx.storeMember.create.mock.calls[1]?.[0].data).toMatchObject({
      userId: "u-ana",
      role: "funcionario",
    });
    expect(await codigo(service.invite(dono, "u-func@x.com", "gestor"))).toBe("ALREADY_IN_TEAM");
    expect(await codigo(service.invite(dono, "u-adm@x.com", "funcionario"))).toBe(
      "EMAIL_ALREADY_EXISTS",
    );
  });

  it("o gestor remove negociador (última unidade: a conta sai); gestor não; o dono não sai por aqui", async () => {
    const { prisma, service } = servico();
    await service.remove(gestor, "u-func");
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(await codigo(service.remove(gestor, "u-gestor2"))).toBe("ONLY_OWNER_MANAGES_MANAGERS");
    expect(await codigo(service.remove(dono, "u-dono"))).toBe("EMPLOYEE_NOT_FOUND");
  });

  it("tirar quem tem outra unidade: sai só desta, a conta fica e a unidade de casa vai pra outra", async () => {
    const { tx, service } = servico({
      pessoas: [pessoa("u-ana", "gestor", { storeId: "loja-1" })],
      vinculos: [vinculo("u-ana", "loja-1", "gestor"), vinculo("u-ana", "loja-2", "gestor")],
    });
    await service.remove(dono, "u-ana");
    expect(tx.storeMember.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ deletedAt: expect.any(Date) }) }),
    );
    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: "u-ana" },
      data: { storeId: "loja-2", role: "gestor" },
    });
    // a conta não foi apagada (nada de e-mail arquivado)
    expect(JSON.stringify(tx.user.update.mock.calls)).not.toContain("radar.archive");
  });

  it("unidade de casa: convite que a pessoa não aceitou não vira acesso (15/12/2026)", async () => {
    const { tx, service } = servico({
      pessoas: [pessoa("u-ana", "funcionario", { storeId: "loja-1" })],
      vinculos: [
        vinculo("u-ana", "loja-1", "funcionario"),
        vinculo("u-ana", "loja-2", "gestor", { status: "PENDING" }),
      ],
    });
    await service.remove(dono, "u-ana");
    // fica sem unidade até aceitar o convite da loja 2; a conta continua
    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: "u-ana" },
      data: { storeId: null },
    });
  });

  it("trocar o papel: o dono promove; o gestor não; quem tem outra unidade também vira negociador (14/12/2026)", async () => {
    const { tx, service } = servico({
      pessoas: [pessoa("u-func", "funcionario"), pessoa("u-ana", "gestor")],
      vinculos: [
        vinculo("u-func", "loja-1", "funcionario"),
        vinculo("u-ana", "loja-1", "gestor"),
        vinculo("u-ana", "loja-2", "gestor"),
      ],
    });
    const promovido = await service.changeRole(dono, "u-func", "gestor");
    expect(promovido.role).toBe("gestor");
    expect(tx.storeMember.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { role: "gestor" } }),
    );
    expect(await codigo(service.changeRole(gestor, "u-func", "gestor"))).toBe(
      "ONLY_OWNER_MANAGES_MANAGERS",
    );
    const rebaixada = await service.changeRole(dono, "u-ana", "funcionario");
    expect(rebaixada.role).toBe("funcionario");
  });

  it("o e-mail do convite diz o papel (gestor / negociador)", async () => {
    const { email, service } = servico();
    await service.invite(dono, "chefe@x.com", "gestor");
    await service.invite(dono, "vendedor@x.com");
    expect(email.send.mock.calls[0]?.[0].subject).toContain("como gestor");
    expect(email.send.mock.calls[1]?.[0].subject).toContain("como negociador");
  });
});

describe("EmployeesService — aceitar o convite (11/12/2026)", () => {
  const conviteDe = (userId: string, user: Linha): Linha => ({
    id: "inv-1",
    token: "tok",
    userId,
    storeId: "loja-1",
    usedAt: null,
    expiresAt: new Date(Date.now() + 86_400_000),
    user,
  });

  it("quem já tem conta não cria senha: precisa entrar e aceitar", async () => {
    const { prisma, service } = servico();
    prisma.employeeInvite.findUnique.mockResolvedValue(
      conviteDe("u-ana", pessoa("u-ana", "gestor")),
    );
    expect(await codigo(service.acceptInvite("tok", { name: "Ana", password: "12345678" }))).toBe(
      "INVITE_NEEDS_LOGIN",
    );
    const info = await service.getInviteByToken("tok");
    expect(info.contaExistente).toBe(true);
  });

  it("aceitar logado: só a conta do convite; o vínculo ativa e o aparelho abre na unidade nova", async () => {
    const ana = pessoa("u-ana", "gestor", { storeId: "loja-2" });
    const { prisma, service } = servico({
      pessoas: [ana],
      vinculos: [
        vinculo("u-ana", "loja-2", "gestor"),
        vinculo("u-ana", "loja-1", "gestor", { status: "PENDING" }),
      ],
    });
    prisma.employeeInvite.findUnique.mockResolvedValue(conviteDe("u-ana", ana));

    const outro = { id: "u-outro", role: "gestor", storeId: "loja-9" } as never;
    expect(await codigo(service.acceptWithAccount(outro, "s-1", "tok"))).toBe(
      "INVITE_OTHER_ACCOUNT",
    );

    const res = await service.acceptWithAccount(ana as never, "s-1", "tok");
    expect(res).toEqual({ storeId: "loja-1" });
    expect(prisma.session.update).toHaveBeenCalledWith({
      where: { id: "s-1" },
      data: { storeId: "loja-1" },
    });
  });
});

describe("EmployeesService — comprador vira da equipe (14/12/2026)", () => {
  const conviteDe = (userId: string, user: Linha): Linha => ({
    id: "inv-1",
    token: "tok",
    userId,
    storeId: "loja-1",
    usedAt: null,
    expiresAt: new Date(Date.now() + 86_400_000),
    user,
  });

  it("o e-mail de comprador pode ser convidado como negociador (vínculo pendente e o e-mail avisa)", async () => {
    const caio = pessoa("u-caio", "revendedor", { storeId: null });
    const { tx, email, service } = servico({ pessoas: [caio], vinculos: [] });
    const res = await service.invite(dono, "u-caio@x.com", "funcionario");
    expect(tx.user.create).not.toHaveBeenCalled();
    expect(tx.storeMember.create.mock.calls[0]?.[0].data).toMatchObject({
      userId: "u-caio",
      storeId: "loja-1",
      role: "funcionario",
      status: "PENDING",
    });
    expect(res.status).toBe("PENDING_ACTIVATION");
    const texto = email.send.mock.calls[0]?.[0].text as string;
    expect(texto).toContain("Você já tem conta");
    expect(texto).toContain("sua conta de comprador vira conta de negociador");
    expect(texto).toContain("deixa de comprar");
  });

  it("a página do convite sabe que é conta de comprador; aceitar logado vira negociador da loja", async () => {
    const caio = pessoa("u-caio", "revendedor", { storeId: null });
    const { prisma, service } = servico({
      pessoas: [caio],
      vinculos: [vinculo("u-caio", "loja-1", "funcionario", { status: "PENDING" })],
    });
    prisma.employeeInvite.findUnique.mockResolvedValue(conviteDe("u-caio", caio));

    const info = await service.getInviteByToken("tok");
    expect(info).toMatchObject({
      contaExistente: true,
      contaDeComprador: true,
      papel: "funcionario",
    });
    expect(await codigo(service.acceptInvite("tok", { name: "Caio", password: "12345678" }))).toBe(
      "INVITE_NEEDS_LOGIN",
    );

    const res = await service.acceptWithAccount(caio as never, "s-1", "tok");
    expect(res).toEqual({ storeId: "loja-1" });
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: "u-caio" },
      data: { storeId: "loja-1", role: "funcionario" },
    });
  });

  it("cancelar o convite de um comprador tira só o convite: a conta dele fica inteira (15/12/2026)", async () => {
    const caio = pessoa("u-caio", "revendedor", { storeId: null, cpf: "52998224725" });
    const { prisma, tx, service } = servico({
      pessoas: [caio],
      vinculos: [vinculo("u-caio", "loja-1", "funcionario", { status: "PENDING" })],
    });

    await service.remove(gestor, "u-caio");

    // o vínculo sai e o convite fecha; nada na pessoa (nem e-mail, nem CPF, nem apagada)
    expect(tx.storeMember.update).toHaveBeenCalledTimes(1);
    expect(tx.employeeInvite.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ userId: "u-caio" }) }),
    );
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it("sem o endereço do site o convite falha com aviso, antes de gravar ou invalidar qualquer coisa", async () => {
    const { config, email, tx, prisma, service } = servico({
      pessoas: [pessoa("u-ana", "funcionario", { status: "PENDING_ACTIVATION" })],
      vinculos: [vinculo("u-ana", "loja-1", "funcionario", { status: "PENDING" })],
    });
    config.get.mockReturnValue(undefined as never);

    const semEndereco = { response: { code: "WEB_BASE_URL_MISSING" } };
    await expect(service.invite(dono, "nova@x.com")).rejects.toMatchObject(semEndereco);
    await expect(service.resendInvite(dono, "u-ana")).rejects.toMatchObject(semEndereco);

    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(tx.employeeInvite.create).not.toHaveBeenCalled();
    expect(tx.employeeInvite.updateMany).not.toHaveBeenCalled();
    expect(email.send).not.toHaveBeenCalled();
  });

  it("o nome de quem convida entra escapado no e-mail (nada de link no lugar do nome)", async () => {
    const { email, service } = servico();
    const esperto = {
      ...(gestor as unknown as Linha),
      name: '<a href="https://golpe.example">Ganhe</a>',
    } as never;
    await service.invite(esperto, "alvo@x.com");
    const html = email.send.mock.calls[0]?.[0].html as string;
    expect(html).not.toContain('<a href="https://golpe.example');
    expect(html).toContain("&lt;a href=&quot;https://golpe.example");
  });

  it("o e-mail de quem já é da equipe de outra unidade não leva o aviso de comprador", async () => {
    const { email, service } = servico({
      pessoas: [pessoa("u-beto", "funcionario", { storeId: "loja-2" })],
      vinculos: [vinculo("u-beto", "loja-2", "funcionario")],
    });
    await service.invite(dono, "u-beto@x.com", "funcionario");
    const texto = email.send.mock.calls[0]?.[0].text as string;
    expect(texto).toContain("Você já tem conta");
    expect(texto).not.toContain("deixa de comprar");
  });

  it("se sair da equipe, a conta apagada libera o e-mail e o CPF (pode voltar a ser comprador)", async () => {
    const caio = pessoa("u-caio", "funcionario", { cpf: "12345678909" });
    const { prisma, service } = servico({
      pessoas: [caio],
      vinculos: [vinculo("u-caio", "loja-1", "funcionario")],
    });
    await service.remove(dono, "u-caio");
    const apagou = prisma.user.update.mock.calls.find(
      (c: [{ data: Record<string, unknown> }]) => c[0].data.deletedAt,
    );
    expect(apagou?.[0].data).toMatchObject({ cpf: null });
    expect(String(apagou?.[0].data.email)).toContain("+deleted-");
  });
});
