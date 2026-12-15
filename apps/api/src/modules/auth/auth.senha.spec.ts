/**
 * "Esqueceu a senha?" (14/12/2026, versão B · código no e-mail): pedir o código, conferir e criar a senha
 * nova. Regras: não entrega quem tem conta; o comprovante é de uso único (vale só pra senha de antes);
 * trocar a senha derruba as outras sessões e já entra; vale pra todo papel, inclusive o administrador
 * (15/12/2026); conta desativada ou apagada não troca.
 */
import { JwtService } from "@nestjs/jwt";

import { AuthService } from "./auth.service";

type Linha = Record<string, unknown>;
const pessoa = (id: string, role = "revendedor", extra: Linha = {}): Linha => ({
  id,
  email: `${id}@x.com`,
  name: id,
  role,
  active: true,
  deletedAt: null,
  passwordHash: `hash-antigo-${id}`,
  storeId: null,
  ...extra,
});

function montar(pessoas: Linha[]) {
  const usuarios = new Map(pessoas.map((p) => [p.id as string, { ...p }]));
  const porEmail = (email: string): Linha | null =>
    [...usuarios.values()].find((u) => u.email === email) ?? null;
  const prisma = {
    user: {
      findUnique: jest.fn(async ({ where }: { where: { email?: string; id?: string } }) =>
        where.email ? porEmail(where.email) : (usuarios.get(where.id ?? "") ?? null),
      ),
      update: jest.fn(async ({ where, data }: { where: { id: string }; data: Linha }) => {
        const u = { ...usuarios.get(where.id), ...data };
        usuarios.set(where.id, u);
        return u;
      }),
    },
    session: {
      updateMany: jest.fn(async () => ({ count: 2 })),
      create: jest.fn(async ({ data }: { data: Linha }) => ({ id: "s-nova", ...data })),
    },
    $transaction: jest.fn(async (ops: Promise<unknown>[]) => Promise.all(ops)),
  };
  const verification = {
    sendPasswordResetCode: jest.fn(async () => ({
      expiresAt: new Date(Date.now() + 600_000),
      cooldownSeconds: 60,
      attemptsRemaining: 5,
    })),
    confirmPasswordResetCode: jest.fn(async () => undefined),
  };
  const jwt = new JwtService({ secret: "segredo-so-do-teste" });
  const service = new AuthService(
    prisma as never,
    jwt,
    {} as never,
    verification as never,
    {} as never,
  );
  return { service, prisma, verification, usuarios };
}

describe("AuthService — esqueceu a senha (14/12/2026)", () => {
  it("pedir o código: manda só pra conta que pode; a resposta é a mesma pra quem não tem conta", async () => {
    const { service, verification } = montar([
      pessoa("caio"),
      pessoa("parado", "revendedor", { active: false }),
      pessoa("apagado", "admin", { deletedAt: new Date() }),
    ]);
    const comConta = await service.pedirCodigoDaSenha(" Caio@X.com ");
    const semConta = await service.pedirCodigoDaSenha("ninguem@x.com");
    const desativada = await service.pedirCodigoDaSenha("parado@x.com");
    const apagada = await service.pedirCodigoDaSenha("apagado@x.com");
    expect(verification.sendPasswordResetCode).toHaveBeenCalledTimes(1);
    expect(verification.sendPasswordResetCode).toHaveBeenCalledWith("caio@x.com", undefined);
    for (const r of [comConta, semConta, desativada, apagada]) {
      expect(r).toEqual({ cooldownSeconds: 60, expiresAt: expect.any(String) });
    }
  });

  it.each(["lojista", "gestor", "funcionario", "revendedor", "admin"])(
    "todo papel cria a senha nova pelo código do e-mail: %s",
    async (papel) => {
      const { service, prisma, verification, usuarios } = montar([pessoa("ana", papel)]);
      await service.pedirCodigoDaSenha("ana@x.com");
      expect(verification.sendPasswordResetCode).toHaveBeenCalledWith("ana@x.com", undefined);

      const { resetToken } = await service.conferirCodigoDaSenha("ana@x.com", "123456");
      const res = await service.criarSenhaNova(resetToken, "senhaNova123", {});
      expect(usuarios.get("ana")?.passwordHash).not.toBe("hash-antigo-ana");
      expect(usuarios.get("ana")?.role).toBe(papel);
      expect(prisma.session.updateMany).toHaveBeenCalledWith({
        where: { userId: "ana", revokedAt: null },
        data: { revokedAt: expect.any(Date) },
      });
      expect(res.user.role).toBe(papel);
    },
  );

  it("conferir o código e criar a senha nova: troca a senha, derruba as sessões e já entra", async () => {
    const { service, prisma, verification, usuarios } = montar([pessoa("caio")]);
    const { resetToken } = await service.conferirCodigoDaSenha("caio@x.com", "123456");
    expect(verification.confirmPasswordResetCode).toHaveBeenCalledWith("caio@x.com", "123456");

    const res = await service.criarSenhaNova(resetToken, "senhaNova123", {});
    const novoHash = usuarios.get("caio")?.passwordHash as string;
    expect(novoHash).not.toBe("hash-antigo-caio");
    expect(novoHash.startsWith("$argon2")).toBe(true);
    expect(prisma.session.updateMany).toHaveBeenCalledWith({
      where: { userId: "caio", revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
    expect(res).toMatchObject({ sessionId: "s-nova", token: expect.any(String) });
  });

  it("o comprovante vale uma vez só (depois da troca, a senha de antes não bate)", async () => {
    const { service } = montar([pessoa("caio")]);
    const { resetToken } = await service.conferirCodigoDaSenha("caio@x.com", "123456");
    await service.criarSenhaNova(resetToken, "senhaNova123", {});
    await expect(service.criarSenhaNova(resetToken, "outraSenha123", {})).rejects.toMatchObject({
      response: { code: "RESET_TOKEN_INVALID" },
    });
  });

  it("o admin trocou o e-mail no meio do caminho: o comprovante do e-mail antigo não vale mais", async () => {
    const { service, usuarios } = montar([pessoa("caio", "lojista")]);
    const { resetToken } = await service.conferirCodigoDaSenha("caio@x.com", "123456");
    usuarios.set("caio", { ...usuarios.get("caio"), email: "novo@x.com" });
    await expect(service.criarSenhaNova(resetToken, "senhaNova123", {})).rejects.toMatchObject({
      response: { code: "RESET_TOKEN_INVALID" },
    });
    expect(usuarios.get("caio")?.passwordHash).toBe("hash-antigo-caio");
  });

  it("comprovante falso, de outro uso ou senha curta não passam", async () => {
    const { service } = montar([pessoa("caio")]);
    await expect(
      service.criarSenhaNova("nao-e-um-token", "senhaNova123", {}),
    ).rejects.toMatchObject({
      response: { code: "RESET_TOKEN_INVALID" },
    });
    const { resetToken } = await service.conferirCodigoDaSenha("caio@x.com", "123456");
    await expect(service.criarSenhaNova(resetToken, "curta", {})).rejects.toMatchObject({
      response: { code: "WEAK_PASSWORD" },
    });
  });

  it("código certo de e-mail sem conta, de conta desativada ou apagada não vira comprovante", async () => {
    const { service } = montar([
      pessoa("parado", "admin", { active: false }),
      pessoa("apagado", "admin", { deletedAt: new Date() }),
    ]);
    for (const email of ["parado@x.com", "apagado@x.com", "ninguem@x.com"]) {
      await expect(service.conferirCodigoDaSenha(email, "123456")).rejects.toMatchObject({
        response: { code: "INVALID_CODE" },
      });
    }
  });
});
