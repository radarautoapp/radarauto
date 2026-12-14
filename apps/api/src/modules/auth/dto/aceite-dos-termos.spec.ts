/**
 * O cadastro (revendedor e lojista) só passa com o aceite dos termos de uso e da política de
 * privacidade: acceptTerms tem que ser exatamente true.
 */
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";

import { RegisterLojistaDto } from "./register-lojista.dto";
import { RegisterRevendedorDto } from "./register-revendedor.dto";

const revendedor = {
  name: "Ana Costa",
  email: "ana@exemplo.com.br",
  phone: "(43) 99999-0000",
  cpf: "111.444.777-35",
  password: "senha12345",
  emailVerificationToken: "x".repeat(30),
};
const lojista = {
  name: "Ana Costa",
  phone: "(43) 99999-0000",
  cpf: "111.444.777-35",
  password: "senha12345",
  cnpj: "11.222.333/0001-81",
  inviteToken: "c".repeat(43),
};

async function erroDoAceite(classe: new () => object, corpo: object): Promise<boolean> {
  const erros = await validate(plainToInstance(classe, corpo));
  return erros.some((e) => e.property === "acceptTerms");
}

describe.each([
  ["revendedor", RegisterRevendedorDto, revendedor],
  ["lojista", RegisterLojistaDto, lojista],
])("cadastro de %s: aceite dos termos", (_nome, classe, corpo) => {
  it("sem o aceite não passa", async () => {
    expect(await erroDoAceite(classe, corpo)).toBe(true);
    expect(await erroDoAceite(classe, { ...corpo, acceptTerms: false })).toBe(true);
    expect(await erroDoAceite(classe, { ...corpo, acceptTerms: "true" })).toBe(true);
  });

  it("com o aceite passa", async () => {
    expect(await erroDoAceite(classe, { ...corpo, acceptTerms: true })).toBe(false);
  });
});

describe("cadastro de lojista sem nome e CPF (14/12/2026)", () => {
  const semNomeNemCpf = {
    phone: lojista.phone,
    password: lojista.password,
    cnpj: lojista.cnpj,
    inviteToken: lojista.inviteToken,
    acceptTerms: true,
  };

  it("passa sem nome e sem CPF", async () => {
    expect(await validate(plainToInstance(RegisterLojistaDto, semNomeNemCpf))).toEqual([]);
  });

  it("se vier um CPF fora do formato, é recusado", async () => {
    const erros = await validate(
      plainToInstance(RegisterLojistaDto, { ...semNomeNemCpf, cpf: "abc" }),
    );
    expect(erros.some((e) => e.property === "cpf")).toBe(true);
  });
});
