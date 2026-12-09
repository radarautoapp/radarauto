/**
 * TarefasController — a chave das tarefas automáticas.
 *
 * A rota não tem login (quem chama é a agenda do Supabase), então a única proteção é o cabeçalho
 * x-cron-secret: sem CRON_SECRET configurado ela recusa (503), com a chave errada recusa (401) e
 * só roda a tarefa com a chave certa.
 */
import { TarefasController } from "./tarefas.controller";

const CHAVE = "c".repeat(40);

function montar(chave: string | undefined) {
  const config = { get: jest.fn().mockReturnValue(chave) };
  const anuncios = { expireListings: jest.fn().mockResolvedValue(3) };
  const testes = { expireTrials: jest.fn().mockResolvedValue(1) };
  const controller = new TarefasController(config as never, anuncios as never, testes as never);
  return { controller, anuncios, testes };
}

describe("TarefasController — chave das tarefas", () => {
  it("sem CRON_SECRET configurado → 503 e não roda", async () => {
    const { controller, anuncios } = montar(undefined);
    await expect(controller.anunciosVencidos(CHAVE)).rejects.toMatchObject({
      response: { code: "CRON_SECRET_AUSENTE" },
    });
    expect(anuncios.expireListings).not.toHaveBeenCalled();
  });

  it("CRON_SECRET curto demais → 503", async () => {
    const { controller } = montar("curta");
    await expect(controller.testesVencidos("curta")).rejects.toMatchObject({
      response: { code: "CRON_SECRET_AUSENTE" },
    });
  });

  it("chave errada ou ausente → 401 e não roda", async () => {
    const { controller, anuncios, testes } = montar(CHAVE);
    await expect(controller.anunciosVencidos("x".repeat(40))).rejects.toMatchObject({
      response: { code: "TAREFA_NAO_AUTORIZADA" },
    });
    await expect(controller.testesVencidos(undefined)).rejects.toMatchObject({
      response: { code: "TAREFA_NAO_AUTORIZADA" },
    });
    expect(anuncios.expireListings).not.toHaveBeenCalled();
    expect(testes.expireTrials).not.toHaveBeenCalled();
  });

  it("chave certa → roda a tarefa e diz quantos mudaram", async () => {
    const { controller } = montar(CHAVE);
    await expect(controller.anunciosVencidos(CHAVE)).resolves.toEqual({
      ok: true,
      tarefa: "anuncios-vencidos",
      alterados: 3,
    });
    await expect(controller.testesVencidos(CHAVE)).resolves.toEqual({
      ok: true,
      tarefa: "testes-vencidos",
      alterados: 1,
    });
  });
});
