/**
 * Quem vê e mexe em cada carro da loja (10/12/2026): o funcionário só nos que ele cadastrou; o lojista em todos.
 */
import { ForbiddenException } from "@nestjs/common";
import { UserRole } from "@prisma/client";

import {
  filtroDosCarrosQueVe,
  garantirQuePodeMexer,
  podeMexerNoCarro,
  veTodosOsCarrosDaLoja,
} from "./quem-mexe-no-carro";

const lojista = { id: "u-dono", role: UserRole.lojista, storeId: "loja-1" };
const funcionario = { id: "u-ana", role: UserRole.funcionario, storeId: "loja-1" };
const doDono = { storeId: "loja-1", listing: { createdById: "u-dono" } };
const daAna = { storeId: "loja-1", listing: { createdById: "u-ana" } };
const doBeto = { storeId: "loja-1", listing: { createdById: "u-beto" } };

describe("quem mexe no carro", () => {
  it("lojista e admin veem todos; o funcionário não", () => {
    expect(veTodosOsCarrosDaLoja({ role: UserRole.lojista })).toBe(true);
    expect(veTodosOsCarrosDaLoja({ role: UserRole.admin })).toBe(true);
    expect(veTodosOsCarrosDaLoja({ role: UserRole.funcionario })).toBe(false);
  });

  it("o filtro da lista: nada a mais pro lojista; só os do funcionário pra ele", () => {
    expect(filtroDosCarrosQueVe(lojista)).toEqual({});
    expect(filtroDosCarrosQueVe(funcionario)).toEqual({ listing: { createdById: "u-ana" } });
  });

  it("o lojista mexe em qualquer carro da loja, inclusive os dos funcionários", () => {
    expect(podeMexerNoCarro(lojista, doDono)).toBe(true);
    expect(podeMexerNoCarro(lojista, daAna)).toBe(true);
  });

  it("o funcionário mexe só no que ele cadastrou", () => {
    expect(podeMexerNoCarro(funcionario, daAna)).toBe(true);
    expect(podeMexerNoCarro(funcionario, doBeto)).toBe(false);
    expect(podeMexerNoCarro(funcionario, doDono)).toBe(false);
  });

  it("carro sem anúncio fica só com o lojista", () => {
    const semAnuncio = { storeId: "loja-1", listing: null };
    expect(podeMexerNoCarro(lojista, semAnuncio)).toBe(true);
    expect(podeMexerNoCarro(funcionario, semAnuncio)).toBe(false);
  });

  it("carro de outra loja: ninguém", () => {
    const deOutraLoja = { storeId: "loja-2", listing: { createdById: "u-ana" } };
    expect(podeMexerNoCarro(lojista, deOutraLoja)).toBe(false);
    expect(podeMexerNoCarro(funcionario, deOutraLoja)).toBe(false);
    expect(podeMexerNoCarro({ ...lojista, storeId: null }, doDono)).toBe(false);
  });

  it("recusa com NOT_ALLOWED e a mensagem da ação", () => {
    expect(() =>
      garantirQuePodeMexer(funcionario, doBeto, "Você não tem permissão para editar este veículo."),
    ).toThrow(ForbiddenException);
    try {
      garantirQuePodeMexer(funcionario, doBeto, "Você não tem permissão para editar este veículo.");
    } catch (erro) {
      expect((erro as ForbiddenException).getResponse()).toEqual({
        code: "NOT_ALLOWED",
        message: "Você não tem permissão para editar este veículo.",
      });
    }
    expect(() => garantirQuePodeMexer(funcionario, daAna, "x")).not.toThrow();
  });
});

describe("quem mexe no carro — o gestor (11/12/2026)", () => {
  const gestor = { id: "u-gestor", role: UserRole.gestor, storeId: "loja-1" };

  it("o gestor vê e mexe em todos os carros da loja, como o dono", () => {
    expect(veTodosOsCarrosDaLoja(gestor)).toBe(true);
    expect(filtroDosCarrosQueVe(gestor)).toEqual({});
    expect(podeMexerNoCarro(gestor, doBeto)).toBe(true);
    expect(podeMexerNoCarro(gestor, doDono)).toBe(true);
    expect(
      podeMexerNoCarro(gestor, { storeId: "loja-2", listing: { createdById: "u-gestor" } }),
    ).toBe(false);
  });
});
