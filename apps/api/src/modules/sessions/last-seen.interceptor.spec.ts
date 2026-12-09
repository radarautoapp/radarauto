/**
 * LastSeenInterceptor — a gravação do "visto por último" é esperada antes do handler (na Vercel a
 * gravação solta congelava e travava a ligação com o banco, 09/12/2026), no máximo 1x por minuto por
 * sessão, e falha nela não derruba a request.
 */
import { CallHandler, ExecutionContext } from "@nestjs/common";
import { lastValueFrom, of } from "rxjs";

import { LastSeenInterceptor } from "./last-seen.interceptor";

function contexto(sessionId?: string): ExecutionContext {
  const req = { user: sessionId ? { sessionId } : undefined };
  return {
    switchToHttp: () => ({ getRequest: () => req }),
  } as unknown as ExecutionContext;
}

describe("LastSeenInterceptor", () => {
  const ordem: string[] = [];
  let update: jest.Mock;
  let interceptor: LastSeenInterceptor;
  const handler: CallHandler = {
    handle: () => {
      ordem.push("handler");
      return of("resposta");
    },
  };

  beforeEach(() => {
    ordem.length = 0;
    update = jest.fn(async () => {
      await new Promise((r) => setTimeout(r, 5));
      ordem.push("gravou");
      return {};
    });
    interceptor = new LastSeenInterceptor({ session: { update } } as never);
  });

  it("espera a gravação terminar antes de seguir pro handler", async () => {
    const resposta = await lastValueFrom(interceptor.intercept(contexto("s1"), handler));
    expect(resposta).toBe("resposta");
    expect(ordem).toEqual(["gravou", "handler"]);
    expect(update).toHaveBeenCalledWith({
      where: { id: "s1" },
      data: { lastSeenAt: expect.any(Date) },
    });
  });

  it("grava no máximo uma vez por minuto por sessão", async () => {
    await lastValueFrom(interceptor.intercept(contexto("s1"), handler));
    await lastValueFrom(interceptor.intercept(contexto("s1"), handler));
    await lastValueFrom(interceptor.intercept(contexto("s2"), handler));
    expect(update).toHaveBeenCalledTimes(2);
  });

  it("falha na gravação não derruba a request", async () => {
    update.mockRejectedValueOnce(new Error("sessão apagada"));
    await expect(lastValueFrom(interceptor.intercept(contexto("s3"), handler))).resolves.toBe(
      "resposta",
    );
  });

  it("sem sessão (rota pública) não grava", async () => {
    await lastValueFrom(interceptor.intercept(contexto(undefined), handler));
    expect(update).not.toHaveBeenCalled();
    expect(ordem).toEqual(["handler"]);
  });
});
