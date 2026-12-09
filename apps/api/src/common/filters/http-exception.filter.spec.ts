/**
 * HttpExceptionFilter — erro 500 sai genérico pro cliente e o erro de verdade fica no registro
 * (res.err, que o pino-http grava na linha "request errored"; 09/12/2026).
 */
import { ArgumentsHost, BadRequestException } from "@nestjs/common";

import { HttpExceptionFilter } from "./http-exception.filter";

function host(): {
  host: ArgumentsHost;
  res: Record<string, unknown> & { status: jest.Mock; json: jest.Mock };
} {
  const res = {} as Record<string, unknown> & { status: jest.Mock; json: jest.Mock };
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  const req = { url: "/api/v1/auth/login", method: "POST", correlationId: "c-1" };
  const h = {
    switchToHttp: () => ({ getResponse: () => res, getRequest: () => req }),
  } as unknown as ArgumentsHost;
  return { host: h, res };
}

describe("HttpExceptionFilter", () => {
  const filtro = new HttpExceptionFilter();
  // o filtro loga o 500 com o Logger do Nest; aqui não precisa sair no terminal
  beforeAll(() => jest.spyOn(console, "error").mockImplementation(() => undefined));

  it("erro não tratado: 500 genérico pro cliente e o erro de verdade em res.err", () => {
    const { host: h, res } = host();
    const erro = new Error("Timed out fetching a new connection from the connection pool");

    filtro.catch(erro, h);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      code: "INTERNAL_ERROR",
      message: "Ocorreu um erro inesperado. Tente novamente em instantes.",
    });
    expect(res.err).toBe(erro);
  });

  it("erro 4xx não marca res.err", () => {
    const { host: h, res } = host();

    filtro.catch(new BadRequestException({ code: "VALIDATION_FAILED", message: "x" }), h);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.err).toBeUndefined();
  });
});
