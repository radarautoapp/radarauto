/**
 * lib/api.ts
 *
 * Cliente HTTP minimalista pra falar com a @radar/api.
 * Single source pra fetch — facilita adicionar token, headers, error handling.
 *
 * Tokens ficam em localStorage (persistem ao fechar o navegador).
 * Access token (curto) + refresh token (longo). No 401 por expiração,
 * tenta renovar via /auth/refresh (com retry) antes de deslogar.
 *
 * Tratamento de erros:
 *  - Resposta !ok → ApiClientError(code, message, status)
 *  - Network failure (TypeError no fetch) → ApiClientError("NETWORK_ERROR", ..., 0)
 *  - Sem resposta em TEMPO_MAXIMO → ApiClientError("TIMEOUT", ..., 0)
 *  - 401 fora do login → emite 'radar:auth-expired' (handler global no layout faz logout). Só quando a API RECUSOU a
 *    renovação: sem internet ou com a API fora, o login guardado fica e a pessoa vê "sem conexão" (15/12/2026;
 *    antes um tropeço de rede apagava a sessão de 90 dias e mandava pro login).
 *  - 409 UNIT_CHANGED → emite 'radar:unidade-trocada' (a pessoa trocou de loja em outra aba)
 *
 * Arquivo (multipart): passe um FormData no `body` — mesmo token, renovação, unidade e erros.
 *
 * Pra mensagens amigáveis no consumidor, use `toFriendlyError` de ./error-messages.
 */
import type { ApiError } from "@radar/types";

import { useAuthStore } from "@/stores/auth.store";

/** O endereço da API. Sem valor padrão: sem a variável o site nem monta (next.config.mjs). */
export const API_URL = process.env.NEXT_PUBLIC_API_URL;
const TOKEN_KEY = "radar:token";
const REFRESH_KEY = "radar:refresh";
const SESSION_KEY = "radar:session";

/**
 * Codes 401 que indicam sessão inválida/expirada (devem deslogar).
 * Outros 401 (ex.: INVALID_CURRENT_PASSWORD) NÃO disparam logout.
 */
const AUTH_EXPIRED_CODES = new Set(["UNAUTHORIZED", "SESSION_INVALID", "REFRESH_INVALID"]);

/** Evento global emitido quando a sessão expira. Handler fica no layout autenticado. */
export const AUTH_EXPIRED_EVENT = "radar:auth-expired";

/** Evento global: a unidade desta tela não é mais a da sessão (trocada em outra aba). Handler no layout. */
export const UNIDADE_TROCADA_EVENT = "radar:unidade-trocada";

/** Quanto espera a API antes de desistir (ms); envio de arquivo espera mais, pela internet do celular. */
const TEMPO_MAXIMO = 20_000;
const TEMPO_MAXIMO_ARQUIVO = 90_000;

export class ApiClientError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

interface RequestOptions extends Omit<RequestInit, "body" | "headers"> {
  body?: unknown;
  headers?: Record<string, string>;
  skipAuth?: boolean;
}

export const tokenStorage = {
  /** A chave do login no armazenamento (quem ouve as outras abas precisa saber qual é). */
  CHAVE_DO_LOGIN: TOKEN_KEY,
  get: (): string | null => {
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem(TOKEN_KEY);
  },
  /** De quem é o login guardado, lido do próprio token (sem perguntar pra API). */
  getUserId: (): string | null => {
    const miolo = tokenStorage.get()?.split(".")[1];
    if (!miolo) return null;
    try {
      const dados = JSON.parse(atob(miolo.replace(/-/g, "+").replace(/_/g, "/"))) as {
        sub?: string;
      };
      return dados.sub ?? null;
    } catch {
      return null;
    }
  },
  set: (token: string): void => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(TOKEN_KEY, token);
  },
  clear: (): void => {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(REFRESH_KEY);
    window.localStorage.removeItem(SESSION_KEY);
  },
  getRefresh: (): string | null => {
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem(REFRESH_KEY);
  },
  setRefresh: (refreshToken: string): void => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(REFRESH_KEY, refreshToken);
  },
  getSessionId: (): string | null => {
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem(SESSION_KEY);
  },
  /** Guarda os 3 valores de uma vez (apos login/registro). */
  setSession: (token: string, refreshToken: string, sessionId: string): void => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(TOKEN_KEY, token);
    window.localStorage.setItem(REFRESH_KEY, refreshToken);
    window.localStorage.setItem(SESSION_KEY, sessionId);
  },
};

/**
 * Renovação de access token via refresh token.
 *
 * Uma única renovação em andamento por vez (fila): se várias requisições
 * baterem 401 ao mesmo tempo, todas aguardam a MESMA promise de refresh,
 * evitando uma tempestade de chamadas a /auth/refresh.
 */
let refreshInFlight: Promise<Renovacao> | null = null;

/** Faz o pedido com prazo: sem resposta, desiste com TIMEOUT (antes a tela ficava carregando pra sempre). */
async function comPrazo(
  ms: number,
  signal: AbortSignal | null | undefined,
  pedir: (prazo: AbortSignal) => Promise<Response>,
): Promise<Response> {
  const desistir = new AbortController();
  const relogio = setTimeout(() => desistir.abort(), ms);
  const cancelar = (): void => desistir.abort();
  if (signal?.aborted) cancelar();
  else signal?.addEventListener("abort", cancelar, { once: true });
  try {
    return await pedir(desistir.signal);
  } catch (err) {
    // quem desistiu foi o relógio, e não quem pediu
    if (desistir.signal.aborted && !signal?.aborted)
      throw new ApiClientError("TIMEOUT", "A conexão demorou demais.", 0);
    throw err;
  } finally {
    clearTimeout(relogio);
    signal?.removeEventListener("abort", cancelar);
  }
}

/** "recusou" = a API disse que a sessão acabou; "falhou" = sem internet ou API fora (a sessão pode estar boa). */
type Renovacao = "ok" | "recusou" | "falhou";

async function callRefreshOnce(): Promise<Renovacao> {
  const refreshToken = tokenStorage.getRefresh();
  const sessionId = tokenStorage.getSessionId();
  if (!refreshToken || !sessionId) return "recusou";

  try {
    const res = await comPrazo(TEMPO_MAXIMO, null, (prazo) =>
      fetch(`${API_URL}/api/v1/auth/refresh`, {
        method: "POST",
        signal: prazo,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, refreshToken }),
      }),
    );
    if (res.status === 401 || res.status === 403) return "recusou";
    if (!res.ok) return "falhou";
    const data = (await res.json()) as { token?: string; refreshToken?: string };
    if (!data.token) return "falhou";
    tokenStorage.set(data.token);
    if (data.refreshToken) tokenStorage.setRefresh(data.refreshToken);
    return "ok";
  } catch {
    return "falhou";
  }
}

/**
 * Tenta renovar o token até `maxAttempts` vezes (recusa não adianta repetir). Reusa a renovação em
 * andamento se já houver uma (fila).
 */
async function tryRefresh(maxAttempts = 3): Promise<Renovacao> {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const r = await callRefreshOnce();
      if (r !== "falhou") return r;
      // pequeno intervalo entre tentativas (200ms, 400ms, ...)
      if (attempt < maxAttempts) await new Promise((res) => setTimeout(res, attempt * 200));
    }
    return "falhou";
  })();

  try {
    return await refreshInFlight;
  } finally {
    refreshInFlight = null;
  }
}

/**
 * O login e a unidade que está na tela. A API recusa (409) se a sessão estiver em outra unidade: a sessão é uma só por
 * navegador, e quem trocava de loja numa aba e voltava pra outra publicava o carro na loja errada (15/12/2026). As
 * rotas /auth não levam (são elas que descobrem e trocam a unidade).
 */
export function cabecalhosDaSessao(path: string): Record<string, string> {
  const token = tokenStorage.get();
  const unidade = path.startsWith("/auth/") ? null : useAuthStore.getState().user?.storeId;
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(unidade ? { "x-unidade": unidade } : {}),
  };
}

async function executeRequest(path: string, options: RequestOptions): Promise<Response> {
  const { body, headers = {}, skipAuth, signal, ...rest } = options;
  const arquivo = typeof FormData !== "undefined" && body instanceof FormData;

  const finalHeaders: Record<string, string> = {
    // com arquivo, quem põe o tipo (e o separador das partes) é o navegador
    ...(arquivo ? {} : { "Content-Type": "application/json" }),
    ...headers,
    ...(skipAuth ? {} : cabecalhosDaSessao(path)),
  };

  return comPrazo(arquivo ? TEMPO_MAXIMO_ARQUIVO : TEMPO_MAXIMO, signal, (prazo) =>
    fetch(`${API_URL}/api/v1${path}`, {
      ...rest,
      signal: prazo,
      headers: finalHeaders,
      body: body === undefined ? undefined : arquivo ? (body as FormData) : JSON.stringify(body),
    }),
  );
}

/** Falha sem resposta da API: cancelado e tempo esgotado sobem como são; o resto é "sem conexão". */
function semResposta(err: unknown): unknown {
  if (err instanceof ApiClientError) return err;
  if (err instanceof DOMException && err.name === "AbortError") return err;
  return new ApiClientError("NETWORK_ERROR", "Sem conexão. Verifique sua internet.", 0);
}

export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { skipAuth } = options;

  let res: Response;
  try {
    res = await executeRequest(path, options);
  } catch (err) {
    throw semResposta(err);
  }

  // Access token expirado: tenta renovar via refresh token e refaz a requisição UMA vez.
  // Só faz sentido se a request usa auth, tínhamos um token, e não é a própria rota de refresh.
  if (
    res.status === 401 &&
    !skipAuth &&
    !path.startsWith("/auth/refresh") &&
    tokenStorage.get() &&
    tokenStorage.getRefresh() &&
    typeof window !== "undefined"
  ) {
    const renovacao = await tryRefresh();
    // não deu pra perguntar: o login guardado pode estar bom, então não desloga
    if (renovacao === "falhou") throw semResposta(null);
    if (renovacao === "ok") {
      try {
        res = await executeRequest(path, options);
      } catch (err) {
        throw semResposta(err);
      }
    }
  }

  if (!res.ok) {
    let payload: ApiError;
    try {
      payload = (await res.json()) as ApiError;
    } catch {
      payload = { code: "UNKNOWN_ERROR", message: "Erro desconhecido" };
    }

    // Sessão de fato expirada (refresh falhou ou não aplicável): emite evento global
    // pro layout deslogar (mas só se já tinha token).
    if (
      res.status === 401 &&
      AUTH_EXPIRED_CODES.has(payload.code) &&
      !skipAuth &&
      tokenStorage.get() &&
      typeof window !== "undefined"
    ) {
      window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
    }
    if (payload.code === "UNIT_CHANGED" && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent(UNIDADE_TROCADA_EVENT));
    }

    throw new ApiClientError(payload.code, payload.message, res.status, payload.details);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
