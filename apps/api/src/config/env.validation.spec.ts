/**
 * Testes das variáveis obrigatórias: sem elas a API não sobe (falha com aviso), em vez de "funcionar" com um valor de
 * teste em produção.
 */
import "reflect-metadata";

import { configSchema } from "./env.validation";

const BASE = {
  DATABASE_URL: "postgresql://x",
  JWT_SECRET: "um-segredo-de-teste-com-mais-de-32-letras",
  CORS_ORIGINS: "https://site.teste",
};
const PRODUCAO = {
  ...BASE,
  NODE_ENV: "production",
  WEB_BASE_URL: "https://site.teste",
  STORAGE_PROVIDER: "supabase",
  EMAIL_PROVIDER: "resend",
};
const sem = (chave: string): Record<string, unknown> =>
  Object.fromEntries(Object.entries(PRODUCAO).filter(([k]) => k !== chave));

describe("configSchema", () => {
  it("produção com tudo sobe", () => {
    expect(() => configSchema(PRODUCAO)).not.toThrow();
  });

  it.each([
    "DATABASE_URL",
    "JWT_SECRET",
    "CORS_ORIGINS",
    "WEB_BASE_URL",
    "STORAGE_PROVIDER",
    "EMAIL_PROVIDER",
  ])("produção sem %s não sobe e diz qual falta", (chave) => {
    expect(() => configSchema(sem(chave))).toThrow(chave);
  });

  it("e-mail ou fotos de teste em produção não sobem", () => {
    expect(() => configSchema({ ...PRODUCAO, EMAIL_PROVIDER: "mock" })).toThrow("EMAIL_PROVIDER");
    expect(() => configSchema({ ...PRODUCAO, STORAGE_PROVIDER: "local" })).toThrow(
      "STORAGE_PROVIDER",
    );
  });

  it("no computador valem os provedores de teste, mas o CORS continua obrigatório", () => {
    expect(() => configSchema({ ...BASE, NODE_ENV: "development" })).not.toThrow();
    const { CORS_ORIGINS: _sem, ...semCors } = BASE;
    expect(() => configSchema({ ...semCors, NODE_ENV: "development" })).toThrow("CORS_ORIGINS");
  });
});
