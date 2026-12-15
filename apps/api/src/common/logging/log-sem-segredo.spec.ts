import { Writable } from "stream";
import { pinoHttp } from "pino-http";

import {
  CAMPOS_ESCONDIDOS_NO_LOG,
  CENSURA_DO_LOG,
  emailSemDono,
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

  it("a busca do admin (nome, e-mail, CNPJ) e o e-mail de quem recebe não ficam no registro", () => {
    expect(limparUrlDoLog("/api/v1/stores/admin/all?q=ana%40loja.com&page=2")).toBe(
      "/api/v1/stores/admin/all?q=[REDACTED]&page=2",
    );
    expect(emailSemDono("ana.silva@loja.com")).toBe("an…@loja.com");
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

  it("tira IP, localização e as credenciais da Vercel dos cabeçalhos, sem mexer no pedido de verdade", () => {
    const cabecalhos = {
      "user-agent": "Mozilla/5.0 (iPhone)",
      "x-vercel-id": "gru1::abc",
      "x-real-ip": "200.100.50.25",
      "x-forwarded-for": "200.100.50.25",
      forwarded: "for=200.100.50.25;sig=abc",
      "x-vercel-forwarded-for": "200.100.50.25",
      "x-vercel-proxied-for": "200.100.50.25",
      "x-vercel-ip-city": "Blumenau",
      "x-vercel-ip-latitude": "-26.9",
      "x-vercel-oidc-token": "eyJ.token.oidc",
      "x-vercel-proxy-signature": "Bearer assinatura",
      "x-vercel-ja4-digest": "t13d_digest",
    };
    const pedido = pedidoSemSegredo({ url: "/api/v1/auth/login", headers: cabecalhos });

    expect(pedido.headers).toEqual({
      "user-agent": "Mozilla/5.0 (iPhone)",
      "x-vercel-id": "gru1::abc",
    });
    // o objeto original continua inteiro (o Express usa o X-Forwarded-For no limite por IP)
    expect(cabecalhos["x-forwarded-for"]).toBe("200.100.50.25");
  });
});
