/**
 * FipeOficialProvider
 *
 * Propósito: capacidade de filtro invertido (marca → ano → modelos) usando
 * os endpoints internos do site oficial da FIPE (veiculos.fipe.org.br).
 *
 * Contexto: BrasilAPI e Parallelum só expõem marca → modelo → ano. O
 * ConsultarModelosAtravesDoAno é a única fonte gratuita do filtro por ano —
 * é o mesmo endpoint que o próprio site da FIPE usa quando o usuário escolhe
 * o ano antes do modelo. Implementa IFipeYearFilterProvider (fipe.interface).
 *
 * Regras importantes:
 *  - Esses endpoints NÃO são API pública oficial (a FIPE não oferece API);
 *    o Cloudflare deles bloqueia IPs de datacenter (Railway incluso). Todo
 *    consumidor DEVE ter fallback; em produção quem responde é o FipeCache
 *    (Postgres), aquecido pelo script warm:fipe de IP residencial.
 *  - Sempre chamado server-side, nunca do browser (CORS + reputação de IP).
 *  - codigoTabelaReferencia muda 1x/mês; cacheado aqui por 6h (getReferenceCode
 *    é público: o FipeService usa pra carimbar o cache e o warm:fipe também).
 *
 * Segurança: nenhum dado de usuário é enviado — só códigos FIPE públicos.
 * Performance: listModelsByYear dispara 1 chamada por combustível existente
 * no ano (tipicamente 2-5), em paralelo; o resultado agregado é cacheado no
 * FipeService (memória + Postgres). ConsultarModelos tem memo interno de
 * 30min pra não repetir a chamada entre listBrandYears e listModelsByYear.
 */
import { HttpException, Injectable } from "@nestjs/common";

import type { FipeBrandYear, FipeModel } from "@radar/types";

import { FIPE_ZERO_KM_YEAR, IFipeYearFilterProvider } from "../fipe.interface";

const BASE = "https://veiculos.fipe.org.br/api/veiculos";
const VEHICLE_TYPE_CAR = 1;
const TIMEOUT_MS = 10_000;
const REFERENCE_TTL_MS = 1000 * 60 * 60 * 6; // 6h — tabela de referência muda 1x/mês
const MODELOS_MEMO_TTL_MS = 1000 * 60 * 30; // 30min — evita chamada dupla anos→modelos

interface FipeOficialLabelValue {
  Label: string;
  Value: string | number;
}
interface FipeOficialReference {
  Codigo: number;
  Mes: string;
}
interface FipeOficialModelsResponse {
  Modelos: FipeOficialLabelValue[];
  Anos: FipeOficialLabelValue[];
}
interface MemoEntry<T> {
  value: T;
  expiresAt: number;
}

@Injectable()
export class FipeOficialProvider implements IFipeYearFilterProvider {
  readonly name = "fipe-oficial";

  private reference: MemoEntry<number> | null = null;
  private readonly modelosMemo = new Map<string, MemoEntry<FipeOficialModelsResponse>>();

  async listBrandYears(brandCode: string): Promise<FipeBrandYear[]> {
    const { Anos } = await this.consultarModelos(brandCode);
    const unique = new Set<number>();
    for (const a of Anos) {
      const year = parseInt(String(a.Value).split("-")[0] ?? "", 10);
      if (Number.isFinite(year)) unique.add(year);
    }
    return [...unique]
      .sort((a, b) => b - a) // desc; 32000 (0 km) fica primeiro naturalmente
      .map((year) => ({
        year,
        label: year === FIPE_ZERO_KM_YEAR ? "0 km" : String(year),
      }));
  }

  async listModelsByYear(brandCode: string, year: number): Promise<FipeModel[]> {
    const { Anos } = await this.consultarModelos(brandCode);
    // Combinações ano+combustível existentes nesse ano (ex: "2020-1", "2020-5")
    const yearCodes = Anos.map((a) => String(a.Value)).filter((v) => v.startsWith(`${year}-`));
    if (yearCodes.length === 0) return [];

    const referenceCode = await this.getReferenceCode();
    const results = await Promise.allSettled(
      yearCodes.map((code) => this.consultarModelosDoAno(brandCode, code, referenceCode)),
    );

    const merged = new Map<string, FipeModel>();
    let anySuccess = false;
    for (const r of results) {
      if (r.status !== "fulfilled") continue;
      anySuccess = true;
      for (const m of r.value) merged.set(m.code, m);
    }
    if (!anySuccess) {
      // Todas as variantes de combustível falharam → propaga pro fallback do service
      const rejected = results.find((r): r is PromiseRejectedResult => r.status === "rejected");
      throw (
        rejected?.reason ??
        new HttpException(
          { code: "FIPE_PROVIDER_ERROR", message: "FIPE oficial sem resposta." },
          502,
        )
      );
    }
    return [...merged.values()].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  }

  /** Referência FIPE vigente (memoizada 6h). Usada pra carimbar o cache. */
  async getReferenceCode(): Promise<number> {
    if (this.reference && this.reference.expiresAt > Date.now()) return this.reference.value;
    const data = await this.post<FipeOficialReference[]>("ConsultarTabelaDeReferencia", {});
    const code = Array.isArray(data) ? data[0]?.Codigo : undefined;
    if (!code) {
      throw new HttpException(
        { code: "FIPE_PROVIDER_ERROR", message: "FIPE oficial: referência indisponível." },
        502,
      );
    }
    this.reference = { value: code, expiresAt: Date.now() + REFERENCE_TTL_MS };
    return code;
  }

  // ---- internos ----

  private async consultarModelos(brandCode: string): Promise<FipeOficialModelsResponse> {
    const hit = this.modelosMemo.get(brandCode);
    if (hit && hit.expiresAt > Date.now()) return hit.value;

    const referenceCode = await this.getReferenceCode();
    const data = await this.post<FipeOficialModelsResponse>("ConsultarModelos", {
      codigoTabelaReferencia: referenceCode,
      codigoTipoVeiculo: VEHICLE_TYPE_CAR,
      codigoMarca: Number(brandCode),
    });
    if (!data || !Array.isArray(data.Anos) || !Array.isArray(data.Modelos)) {
      throw new HttpException(
        { code: "FIPE_PROVIDER_ERROR", message: "FIPE oficial: resposta inesperada." },
        502,
      );
    }
    this.modelosMemo.set(brandCode, {
      value: data,
      expiresAt: Date.now() + MODELOS_MEMO_TTL_MS,
    });
    return data;
  }

  private async consultarModelosDoAno(
    brandCode: string,
    yearCode: string, // ex: "2020-1" (ano + código do combustível)
    referenceCode: number,
  ): Promise<FipeModel[]> {
    const [yearPart, fuelPart] = yearCode.split("-");
    const data = await this.post<FipeOficialLabelValue[]>("ConsultarModelosAtravesDoAno", {
      codigoTabelaReferencia: referenceCode,
      codigoTipoVeiculo: VEHICLE_TYPE_CAR,
      codigoMarca: Number(brandCode),
      ano: yearCode,
      codigoTipoCombustivel: Number(fuelPart),
      anoModelo: Number(yearPart),
    });
    // Quando não há resultado, a FIPE devolve objeto de erro em vez de array
    if (!Array.isArray(data)) return [];
    return data.map((m) => ({ code: String(m.Value), name: m.Label }));
  }

  private async post<T>(path: string, body: Record<string, unknown>): Promise<T> {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(`${BASE}/${path}`, {
        method: "POST",
        signal: ctrl.signal,
        headers: {
          "Content-Type": "application/json",
          Referer: "https://veiculos.fipe.org.br/",
          "User-Agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
        },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        throw new HttpException(
          { code: "FIPE_PROVIDER_ERROR", message: `FIPE oficial status ${res.status}` },
          502,
        );
      }
      try {
        return (await res.json()) as T;
      } catch {
        // HTML do Cloudflare com status 200, por exemplo
        throw new HttpException(
          { code: "FIPE_PROVIDER_ERROR", message: "FIPE oficial: resposta não-JSON (bloqueio?)" },
          502,
        );
      }
    } finally {
      clearTimeout(timer);
    }
  }
}
