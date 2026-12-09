/**
 * PassoPreco
 *
 * Propósito: o passo Preço do cadastro — a caixa grande do preço, o velocímetro, a dica de quanto
 *   falta pra próxima faixa do Radar e as duas referências (Tabela FIPE e Recomendado).
 * Contexto: VehicleWizard (último passo no cadastro e na edição).
 * Regras importantes: as faixas e a conta do % são as do Radar (FAIXAS_FIPE, diffFipe, precoAteFaixa
 *   em @/lib/faixas-fipe). Sem FIPE (modelo fora da tabela) não há velocímetro nem dica: só o preço.
 *   O recomendado vem do backend (POST /pricing/recommend); "Usar" só copia o valor pra caixa.
 * A11y: o campo tem rótulo; a dica é texto comum; o botão "Usar" diz o valor que aplica.
 */
"use client";

import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";
import { diffFipe, FAIXAS_FIPE, precoAteFaixa } from "@/lib/faixas-fipe";

import { brl, reaisToCents } from "./helpers";
import { Velocimetro } from "./Velocimetro";

export interface Recomendado {
  priceCents: number;
  /** Diferença % do recomendado pra FIPE (vem do backend). */
  diffPercent: number;
  /** "comparables" (média dos anúncios parecidos) ou "default" (poucos parecidos: conta pela FIPE). */
  source: string;
  sampleSize: number;
}

export interface PassoPrecoProps {
  precoReais: number | "";
  onPreco: (v: number | "") => void;
  fipeCents: number;
  recomendado: Recomendado | null;
  recCarregando: boolean;
}

// A próxima faixa que o preço ainda não alcançou (na ordem em que aparecem baixando o preço).
const PROXIMAS = [
  { alvo: -1, ganho: "ganha o selo de abaixo da FIPE" },
  { alvo: FAIXAS_FIPE.bemAbaixo, ganho: "fica bem abaixo da FIPE" },
  { alvo: FAIXAS_FIPE.oportunidade, ganho: "vira Oportunidade no Radar" },
];

export function PassoPreco({
  precoReais,
  onPreco,
  fipeCents,
  recomendado,
  recCarregando,
}: PassoPrecoProps): JSX.Element {
  const precoCents = typeof precoReais === "number" ? reaisToCents(precoReais) : 0;
  const temFipe = fipeCents > 0;
  const diff = temFipe && precoCents > 0 ? diffFipe(precoCents, fipeCents) : null;
  const proxima = diff === null ? undefined : PROXIMAS.find((p) => diff > p.alvo);
  const falta = proxima ? precoCents - precoAteFaixa(fipeCents, proxima.alvo) : 0;

  return (
    <div className="cad-preco">
      <div className={`cad-preco-linha${temFipe ? "" : " sem-fipe"}`}>
        <label className="cad-preco-caixa">
          <span className="cad-preco-rs">R$</span>
          <input
            className="cad-preco-campo"
            inputMode="numeric"
            placeholder="0"
            autoFocus
            aria-label="Preço de venda, em reais"
            value={
              precoReais === "" || precoReais == null ? "" : precoReais.toLocaleString("pt-BR")
            }
            onChange={(e) => {
              const d = e.target.value.replace(/\D/g, "");
              onPreco(d ? parseInt(d, 10) : "");
            }}
          />
        </label>
        {temFipe && <Velocimetro diff={diff} />}
        {diff !== null &&
          (proxima ? (
            <p className="cad-dica">
              <IconeDuo nome="bolt" tamanho={22} tom="amarelo" />
              <span>
                <b>R$ {brl(falta)} a menos</b> e ele {proxima.ganho}
              </span>
            </p>
          ) : (
            <p className="cad-dica">
              <IconeDuo nome="check" tamanho={22} tom="verde" />
              <span>
                <b>Oportunidade</b> no Radar: aparece no filtro e o card mostra a economia
              </span>
            </p>
          ))}
      </div>

      <div className="cad-refs">
        <div className="cad-ref cad-ref-fipe">
          <span className="cad-ref-rot">Tabela FIPE</span>
          <strong className="cad-ref-valor">{temFipe ? `R$ ${brl(fipeCents)}` : "—"}</strong>
          <span className="cad-ref-pe">
            {temFipe ? "referência oficial" : "esse modelo não tem FIPE"}
          </span>
        </div>
        <div className="cad-ref cad-ref-rec">
          <span className="cad-ref-cab">
            <span className="cad-ref-rot">
              <IconeDuo nome="bolt" tamanho={16} tom="amarelo" />
              Recomendado
            </span>
            {recomendado && recomendado.priceCents > 0 && (
              <button
                type="button"
                className="cad-ref-usar"
                onClick={() => onPreco(recomendado.priceCents / 100)}
                aria-label={`Usar o preço recomendado, R$ ${brl(recomendado.priceCents)}`}
              >
                Usar
              </button>
            )}
          </span>
          <strong className="cad-ref-valor">
            {recCarregando
              ? "Calculando…"
              : recomendado && recomendado.priceCents > 0
                ? `R$ ${brl(recomendado.priceCents)}`
                : "—"}
          </strong>
          {!recCarregando && recomendado && recomendado.priceCents > 0 && (
            <span className="cad-ref-pe">
              {recomendado.source === "comparables"
                ? `com base em ${recomendado.sampleSize} ${recomendado.sampleSize === 1 ? "anúncio parecido" : "anúncios parecidos"}`
                : `${Math.abs(recomendado.diffPercent)}% abaixo da FIPE · poucos parecidos ainda`}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
