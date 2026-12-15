/**
 * JwtAuthGuard — o que vira 401, o que não vira, e a unidade da tela (15/12/2026).
 */
import {
  ConflictException,
  ExecutionContext,
  HttpException,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";

import { JwtAuthGuard } from "./jwt-auth.guard";

const guarda = new JwtAuthGuard(new Reflector());
const pedido = (headers: Record<string, string> = {}): ExecutionContext =>
  ({ switchToHttp: () => ({ getRequest: () => ({ headers }) }) }) as unknown as ExecutionContext;
const gestora = { id: "u-1", storeId: "loja-a" };

describe("JwtAuthGuard", () => {
  it("sem usuário ou sessão recusada: 401", () => {
    expect(() => guarda.handleRequest(null, false, null, pedido())).toThrow(UnauthorizedException);
    expect(() =>
      guarda.handleRequest(new UnauthorizedException("x"), false, null, pedido()),
    ).toThrow(UnauthorizedException);
  });

  it("banco fora do ar não é sessão inválida: o erro sobe (500) e ninguém é deslogado", () => {
    const erro = new Error("Timed out fetching a new connection from the connection pool");
    expect(() => guarda.handleRequest(erro, false, null, pedido())).toThrow(erro);
    expect(erro).not.toBeInstanceOf(HttpException);
  });

  it("a tela de uma loja não grava na outra: x-unidade diferente da sessão é recusado", () => {
    expect(() =>
      guarda.handleRequest(null, gestora, null, pedido({ "x-unidade": "loja-b" })),
    ).toThrow(ConflictException);
    expect(guarda.handleRequest(null, gestora, null, pedido({ "x-unidade": "loja-a" }))).toBe(
      gestora,
    );
    // site antigo, comprador e admin não mandam o cabeçalho
    expect(guarda.handleRequest(null, gestora, null, pedido())).toBe(gestora);
  });
});
