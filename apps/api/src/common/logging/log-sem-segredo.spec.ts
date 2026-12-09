import { Writable } from "stream";
import { pinoHttp } from "pino-http";

import {
  CAMPOS_ESCONDIDOS_NO_LOG,
  CENSURA_DO_LOG,
  limparUrlDoLog,
  pedidoSemSegredo,
} from "./log-sem-segredo";

describe("log-sem-segredo", () => {
  it("corta o token do convite na URL e deixa as outras como estão", () => {
    expect(limparUrlDoLog("/api/v1/employees/invite/abc123def")).toBe(
      "/api/v1/employees/invite/[REDACTED]",
    );
    expect(limparUrlDoLog("/api/v1/employees/invite/abc123/accept")).toBe(
      "/api/v1/employees/invite/[REDACTED]/accept",
    );
    expect(limparUrlDoLog("/api/v1/convites-loja/Xy_9-abc?x=1")).toBe(
      "/api/v1/convites-loja/[REDACTED]?x=1",
    );
    expect(limparUrlDoLog("/api/v1/vehicles?page=2")).toBe("/api/v1/vehicles?page=2");
    expect(limparUrlDoLog(undefined)).toBeUndefined();
  });

  it("o log do pedido não leva a chave das tarefas, o token do convite nem o login", () => {
    const linhas: string[] = [];
    const destino = new Writable({
      write(pedaco, _codificacao, pronto) {
        linhas.push(pedaco.toString());
        pronto();
      },
    });
    const { logger } = pinoHttp(
      {
        redact: { paths: CAMPOS_ESCONDIDOS_NO_LOG, censor: CENSURA_DO_LOG },
        serializers: { req: pedidoSemSegredo },
      },
      destino,
    );

    logger.info(
      {
        req: {
          method: "POST",
          url: "/api/v1/employees/invite/token-secreto-123/accept",
          headers: { "x-cron-secret": "chave-das-tarefas", authorization: "Bearer abc.def" },
          params: { token: "token-secreto-123" },
        },
      },
      "pedido",
    );

    const saida = linhas.join("");
    expect(saida).toContain("/api/v1/employees/invite/[REDACTED]/accept");
    expect(saida).not.toContain("chave-das-tarefas");
    expect(saida).not.toContain("token-secreto-123");
    expect(saida).not.toContain("Bearer abc.def");
  });
});
