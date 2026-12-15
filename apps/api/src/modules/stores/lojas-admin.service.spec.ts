/**
 * LojasAdminService — o admin troca o e-mail de entrada do dono e exclui a loja (15/12/2026).
 *
 * Um banco de mentira guarda pessoas, vínculos, carros, sessões e convites, pra conferir o estado no fim (e não só
 * quais funções foram chamadas): quem perde a conta, quem fica e o que volta a ficar livre.
 */
import "reflect-metadata";

import { GUARDS_METADATA } from "@nestjs/common/constants";
import { plainToInstance } from "class-transformer";
import { validateSync } from "class-validator";

import { ROLES_KEY } from "../../common/decorators/roles.decorator";
import { RoleGuard } from "../../common/guards/role.guard";
import { ExcluirLojaDto } from "./dto/excluir-loja.dto";
import { TrocarEmailDoDonoDto } from "./dto/trocar-email-do-dono.dto";
import { LojasAdminService } from "./lojas-admin.service";
import { StoresController } from "./stores.controller";

type Linha = Record<string, unknown>;

const QUEM = { id: "u-admin", correlationId: "c-1", ip: "200.1.2.3", userAgent: "teste" };

const pessoa = (id: string, role: string, storeId: string | null, extra: Linha = {}): Linha => ({
  id,
  email: `${id}@x.com`,
  name: id,
  role,
  storeId,
  status: "ACTIVE",
  passwordHash: "hash",
  cpf: `cpf-${id}`,
  deletedAt: null,
  ...extra,
});
const vinculo = (userId: string, storeId: string, role: string, extra: Linha = {}): Linha => ({
  id: `m-${userId}-${storeId}`,
  userId,
  storeId,
  role,
  status: "ACTIVE",
  deletedAt: null,
  createdAt: new Date(2026, 0, 1),
  ...extra,
});
const loja = (id: string, extra: Linha = {}): Linha => ({
  id,
  name: "FLASH CAR STORE",
  city: "JOINVILLE",
  state: "SC",
  cnpj: "11222333000181",
  sellingStatus: "APPROVED",
  deletedAt: null,
  ...extra,
});

function banco(inicio: {
  lojas?: Linha[];
  pessoas?: Linha[];
  vinculos?: Linha[];
  carros?: Linha[];
  sessoes?: Linha[];
  convitesDeLoja?: Linha[];
}) {
  const t = {
    lojas: inicio.lojas ?? [loja("loja-1")],
    pessoas: inicio.pessoas ?? [pessoa("dona", "lojista", "loja-1")],
    vinculos: inicio.vinculos ?? [vinculo("dona", "loja-1", "lojista")],
    carros: inicio.carros ?? [],
    anuncios: (inicio.carros ?? []).map((c): Linha => ({ ...c, id: `a-${c.id}` })),
    sessoes: inicio.sessoes ?? [],
    convitesDeLoja: inicio.convitesDeLoja ?? [],
    auditoria: [] as Linha[],
  };
  const muda = (linhas: Linha[], data: Linha): { count: number } => {
    linhas.forEach((l) => Object.assign(l, data));
    return { count: linhas.length };
  };
  const tx = {
    $executeRaw: jest.fn(async () => 0),
    store: {
      findFirst: jest.fn(async ({ where, select }: { where: Linha; select?: Linha }) => {
        const l = t.lojas.find((x) => x.id === where.id && !x.deletedAt);
        if (!l) return null;
        if (!select) return { ...l }; // cópia, como o banco devolve: mudar a linha depois não muda o que já foi lido
        const donos = t.vinculos
          .filter((v) => v.storeId === l.id && v.role === "lojista" && !v.deletedAt)
          .map((v) => t.pessoas.find((p) => p.id === v.userId && !p.deletedAt))
          .filter((p) => p !== undefined)
          .map((p) => ({ user: { ...p } }));
        return { ...l, members: donos.slice(0, 1) };
      }),
      update: jest.fn(async ({ where, data }: { where: Linha; data: Linha }) =>
        muda(
          t.lojas.filter((l) => l.id === where.id),
          data,
        ),
      ),
    },
    user: {
      findUnique: jest.fn(
        async ({ where }: { where: Linha }) =>
          t.pessoas.find((p) => p.email === where.email) ?? null,
      ),
      update: jest.fn(async ({ where, data }: { where: Linha; data: Linha }) =>
        muda(
          t.pessoas.filter((p) => p.id === where.id),
          data,
        ),
      ),
    },
    storeMember: {
      findMany: jest.fn(async ({ where, include }: { where: Linha; include?: Linha }) =>
        t.vinculos
          .filter(
            (v) =>
              !v.deletedAt &&
              (!where.storeId || v.storeId === where.storeId) &&
              (!where.userId || v.userId === where.userId) &&
              (!where.id || v.id !== (where.id as { not: string }).not),
          )
          .map((v) =>
            include ? { ...v, user: { ...t.pessoas.find((p) => p.id === v.userId) } } : { ...v },
          ),
      ),
      update: jest.fn(async ({ where, data }: { where: Linha; data: Linha }) =>
        muda(
          t.vinculos.filter((v) => v.id === where.id),
          data,
        ),
      ),
    },
    session: {
      updateMany: jest.fn(async ({ where, data }: { where: Linha; data: Linha }) => {
        const ou = where.OR as { storeId: string | null }[] | undefined;
        return muda(
          t.sessoes.filter(
            (s) =>
              s.userId === where.userId &&
              !s.revokedAt &&
              (!ou || ou.some((o) => o.storeId === s.storeId)),
          ),
          data,
        );
      }),
    },
    employeeInvite: { updateMany: jest.fn(async () => ({ count: 0 })) },
    storeInvite: {
      updateMany: jest.fn(async ({ where, data }: { where: Linha; data: Linha }) =>
        muda(
          t.convitesDeLoja.filter((c) => c.email === where.email && !c.usedAt && !c.canceledAt),
          data,
        ),
      ),
    },
    listing: {
      updateMany: jest.fn(
        async ({ where, data }: { where: { vehicle: { storeId: string } }; data: Linha }) =>
          muda(
            t.anuncios.filter((a) => a.storeId === where.vehicle.storeId && !a.deletedAt),
            data,
          ),
      ),
    },
    vehicle: {
      updateMany: jest.fn(async ({ where, data }: { where: Linha; data: Linha }) =>
        muda(
          t.carros.filter((c) => c.storeId === where.storeId && !c.deletedAt),
          data,
        ),
      ),
    },
    auditLog: {
      create: jest.fn(async ({ data }: { data: Linha }) => {
        t.auditoria.push(data);
        return data;
      }),
    },
  };
  const prisma = {
    ...tx,
    $transaction: jest.fn(async (f: (x: typeof tx) => unknown) => f(tx)),
  };
  const email = {
    send: jest.fn(async (_: { to: string; subject: string; html: string; text: string }) => {}),
  };
  const config = { get: jest.fn(() => "https://flashcar.store/vendas" as string | undefined) };
  const service = new LojasAdminService(prisma as never, config as never, email as never);
  const gente = (id: string): Linha => t.pessoas.find((p) => p.id === id)!;
  return { t, tx, prisma, email, config, service, gente };
}

const codigo = async (p: Promise<unknown>): Promise<string> =>
  p.then(
    () => "passou",
    (e: { response?: { code?: string } }) => e.response?.code ?? String(e),
  );

describe("LojasAdminService — trocar o e-mail de entrada do dono", () => {
  it("troca o login, derruba as sessões, leva o convite aberto junto e avisa no e-mail novo", async () => {
    const { t, email, service, gente } = banco({
      sessoes: [
        { id: "s1", userId: "dona", storeId: null, revokedAt: null },
        { id: "s2", userId: "outro", storeId: null, revokedAt: null },
      ],
      convitesDeLoja: [
        { id: "c1", email: "dona@x.com", usedAt: null, canceledAt: null },
        { id: "c2", email: "dona@x.com", usedAt: new Date(), canceledAt: null },
      ],
    });
    const r = await service.trocarEmailDoDono("loja-1", "  Nova.Dona@Loja.com ", QUEM);

    expect(r).toEqual({ email: "nova.dona@loja.com", avisoEnviado: true });
    expect(gente("dona")).toMatchObject({ email: "nova.dona@loja.com", passwordHash: "hash" });
    expect(t.sessoes.map((s) => !!s.revokedAt)).toEqual([true, false]);
    expect(t.convitesDeLoja.map((c) => c.email)).toEqual(["nova.dona@loja.com", "dona@x.com"]);

    expect(email.send).toHaveBeenCalledTimes(1);
    const aviso = email.send.mock.calls[0]![0];
    expect(aviso.to).toBe("nova.dona@loja.com");
    expect(aviso.html).toContain("FLASH CAR STORE (JOINVILLE/SC)");
    expect(aviso.html).toContain("https://flashcar.store/vendas/login");
    expect(aviso.text).toContain("https://flashcar.store/vendas/esqueci-senha");
  });

  it("registra quem trocou, sem guardar o e-mail inteiro", async () => {
    const { t, service } = banco({});
    await service.trocarEmailDoDono("loja-1", "nova@loja.com", QUEM);
    expect(t.auditoria).toHaveLength(1);
    expect(t.auditoria[0]).toMatchObject({
      actorId: "u-admin",
      action: "store.owner_email_changed",
      resourceId: "dona",
      correlationId: "c-1",
      ip: "200.1.2.3",
    });
    const guardado = JSON.stringify(t.auditoria[0]);
    expect(guardado).not.toContain("dona@x.com");
    expect(guardado).not.toContain("nova@loja.com");
  });

  it("e-mail que já tem conta (de quem for): recusa e não muda nada", async () => {
    const { t, email, prisma, service, gente } = banco({
      pessoas: [pessoa("dona", "lojista", "loja-1"), pessoa("comprador", "revendedor", null)],
    });
    expect(await codigo(service.trocarEmailDoDono("loja-1", "COMPRADOR@x.com", QUEM))).toBe(
      "EMAIL_IN_USE",
    );
    expect(gente("dona").email).toBe("dona@x.com");
    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(email.send).not.toHaveBeenCalled();
    expect(t.auditoria).toHaveLength(0);
  });

  it("o mesmo e-mail: não derruba ninguém nem manda aviso", async () => {
    const { email, prisma, service } = banco({});
    const r = await service.trocarEmailDoDono("loja-1", "DONA@x.com", QUEM);
    expect(r).toEqual({ email: "dona@x.com", avisoEnviado: false });
    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(email.send).not.toHaveBeenCalled();
  });

  it("loja que não existe, já excluída ou sem dono: avisa", async () => {
    const { service } = banco({
      lojas: [loja("loja-1", { deletedAt: new Date() }), loja("loja-2")],
      vinculos: [],
    });
    expect(await codigo(service.trocarEmailDoDono("nao-tem", "a@b.com", QUEM))).toBe(
      "STORE_NOT_FOUND",
    );
    expect(await codigo(service.trocarEmailDoDono("loja-1", "a@b.com", QUEM))).toBe(
      "STORE_NOT_FOUND",
    );
    expect(await codigo(service.trocarEmailDoDono("loja-2", "a@b.com", QUEM))).toBe(
      "STORE_WITHOUT_OWNER",
    );
  });

  it("o aviso que não sai não desfaz a troca; sem o endereço do site, nem começa", async () => {
    const { email, config, service, gente } = banco({});
    email.send.mockRejectedValueOnce(new Error("fora do ar"));
    expect(await service.trocarEmailDoDono("loja-1", "nova@loja.com", QUEM)).toEqual({
      email: "nova@loja.com",
      avisoEnviado: false,
    });
    expect(gente("dona").email).toBe("nova@loja.com");

    config.get.mockReturnValue(undefined);
    expect(await codigo(service.trocarEmailDoDono("loja-1", "outra@loja.com", QUEM))).toBe(
      "WEB_BASE_URL_MISSING",
    );
    expect(gente("dona").email).toBe("nova@loja.com");
  });

  it("o nome da loja entra escapado no e-mail", async () => {
    const { email, service } = banco({ lojas: [loja("loja-1", { name: '<a href="x">Loja</a>' })] });
    await service.trocarEmailDoDono("loja-1", "nova@loja.com", QUEM);
    expect(email.send.mock.calls[0]![0].html).not.toContain('<a href="x">Loja');
  });
});

describe("LojasAdminService — excluir a loja", () => {
  const cheia = () =>
    banco({
      lojas: [loja("loja-1"), loja("loja-2", { cnpj: "99888777000166" })],
      pessoas: [
        pessoa("dona", "lojista", "loja-1"),
        pessoa("gestora", "gestor", "loja-1"),
        pessoa("vendedor", "funcionario", "loja-1"),
        pessoa("comprador", "revendedor", null),
        pessoa("convidado", "funcionario", "loja-1", {
          status: "PENDING_ACTIVATION",
          passwordHash: null,
        }),
        pessoa("de-fora", "lojista", "loja-2"),
      ],
      vinculos: [
        vinculo("dona", "loja-1", "lojista"),
        vinculo("gestora", "loja-1", "gestor"),
        vinculo("gestora", "loja-2", "funcionario"),
        vinculo("vendedor", "loja-1", "funcionario"),
        vinculo("comprador", "loja-1", "funcionario", { status: "PENDING" }),
        vinculo("convidado", "loja-1", "funcionario", { status: "PENDING" }),
        vinculo("de-fora", "loja-2", "lojista"),
      ],
      carros: [
        { id: "c1", storeId: "loja-1", deletedAt: null },
        { id: "c2", storeId: "loja-1", deletedAt: null },
        { id: "c3", storeId: "loja-2", deletedAt: null },
      ],
      sessoes: [
        { id: "s-dona", userId: "dona", storeId: null, revokedAt: null },
        { id: "s-gestora-1", userId: "gestora", storeId: "loja-1", revokedAt: null },
        { id: "s-gestora-2", userId: "gestora", storeId: "loja-2", revokedAt: null },
        { id: "s-comprador", userId: "comprador", storeId: null, revokedAt: null },
        { id: "s-de-fora", userId: "de-fora", storeId: null, revokedAt: null },
      ],
    });

  it("os carros saem do ar e a outra loja não é tocada", async () => {
    const { t, service } = cheia();
    await service.excluir("loja-1", QUEM);
    expect(t.carros.map((c) => !!c.deletedAt)).toEqual([true, true, false]);
    expect(t.anuncios.map((a) => !!a.deletedAt)).toEqual([true, true, false]);
    expect(t.lojas.map((l) => !!l.deletedAt)).toEqual([true, false]);
  });

  it("libera o CNPJ e o e-mail pra um cadastro novo, guardando o valor antigo", async () => {
    const { t, service, gente } = cheia();
    await service.excluir("loja-1", QUEM);
    expect(t.lojas.some((l) => l.cnpj === "11222333000181")).toBe(false);
    expect(String(t.lojas[0]!.cnpj)).toMatch(/^11222333000181\+deleted-\d+$/);
    expect(t.pessoas.some((p) => p.email === "dona@x.com")).toBe(false);
    expect(gente("dona")).toMatchObject({ cpf: null, deletedAt: expect.any(Date) });
    expect(String(gente("dona").email)).toMatch(/^dona@x\.com\+deleted-\d+@radar\.archive$/);
  });

  it("quem só tinha esta loja perde a conta; quem tem outra fica nela; o comprador convidado segue comprador", async () => {
    const { t, service, gente } = cheia();
    await service.excluir("loja-1", QUEM);

    for (const id of ["dona", "vendedor", "convidado"]) expect(gente(id).deletedAt).toBeTruthy();
    expect(gente("gestora")).toMatchObject({
      deletedAt: null,
      email: "gestora@x.com",
      storeId: "loja-2",
      role: "funcionario",
    });
    expect(gente("comprador")).toMatchObject({
      deletedAt: null,
      email: "comprador@x.com",
      role: "revendedor",
      cpf: "cpf-comprador",
    });
    expect(gente("de-fora")).toMatchObject({ deletedAt: null, storeId: "loja-2" });

    expect(t.vinculos.filter((v) => v.storeId === "loja-1").every((v) => v.deletedAt)).toBe(true);
    expect(t.vinculos.filter((v) => v.storeId === "loja-2").some((v) => v.deletedAt)).toBe(false);
    const caiu = Object.fromEntries(t.sessoes.map((s) => [s.id, !!s.revokedAt]));
    expect(caiu).toEqual({
      "s-dona": true,
      "s-gestora-1": true,
      "s-gestora-2": false,
      "s-comprador": false,
      "s-de-fora": false,
    });
  });

  it("dona de duas lojas: sai só desta e continua na outra", async () => {
    const { t, service, gente } = banco({
      lojas: [loja("loja-1"), loja("loja-2", { cnpj: "99888777000166" })],
      vinculos: [vinculo("dona", "loja-1", "lojista"), vinculo("dona", "loja-2", "lojista")],
      sessoes: [{ id: "s", userId: "dona", storeId: "loja-2", revokedAt: null }],
    });
    await service.excluir("loja-1", QUEM);
    expect(gente("dona")).toMatchObject({
      deletedAt: null,
      email: "dona@x.com",
      storeId: "loja-2",
      role: "lojista",
    });
    expect(t.sessoes[0]!.revokedAt).toBeNull();
  });

  it("tudo sai com a mesma data (é por ela que dá pra trazer de volta) e fica registrado", async () => {
    const { t, service, gente } = cheia();
    await service.excluir("loja-1", QUEM);
    const data = t.lojas[0]!.deletedAt;
    expect(t.carros[0]!.deletedAt).toBe(data);
    expect(gente("dona").deletedAt).toBe(data);
    expect(t.vinculos[0]!.deletedAt).toBe(data);
    expect(t.auditoria).toEqual([
      expect.objectContaining({
        actorId: "u-admin",
        action: "store.deleted",
        resourceId: "loja-1",
        before: expect.objectContaining({ cnpj: "11222333000181", carros: 2, pessoas: 5 }),
      }),
    ]);
  });

  it("dois toques em Excluir: o segundo não acha mais a loja", async () => {
    const { t, tx, service } = cheia();
    await service.excluir("loja-1", QUEM);
    expect(await codigo(service.excluir("loja-1", QUEM))).toBe("STORE_NOT_FOUND");
    expect(tx.$executeRaw).toHaveBeenCalledTimes(2); // a trava vem antes de olhar a loja
    expect(t.auditoria).toHaveLength(1);
  });
});

describe("as rotas novas", () => {
  it.each(["trocarEmailDoDono", "excluirLoja"] as const)("%s: só o admin", (rota) => {
    const funcao = StoresController.prototype[rota];
    expect(Reflect.getMetadata(ROLES_KEY, funcao)).toEqual(["admin"]);
    expect(Reflect.getMetadata(GUARDS_METADATA, funcao)).toContain(RoleGuard);
  });

  it("excluir sem a confirmação não passa; e-mail torto também não", () => {
    const erros = (classe: new () => object, corpo: object): number =>
      validateSync(plainToInstance(classe, corpo)).length;
    expect(erros(ExcluirLojaDto, {})).toBe(1);
    expect(erros(ExcluirLojaDto, { confirmed: "true" })).toBe(1);
    expect(erros(ExcluirLojaDto, { confirmed: true })).toBe(0);
    expect(erros(TrocarEmailDoDonoDto, { email: "sem-arroba" })).toBe(1);
    expect(erros(TrocarEmailDoDonoDto, { email: "ok@loja.com" })).toBe(0);
  });
});
