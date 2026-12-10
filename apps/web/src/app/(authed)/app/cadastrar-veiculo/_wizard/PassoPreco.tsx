/**
 * PassoPreco
 *
 * Propósito: o passo Preço do cadastro — a caixa grande do preço, o velocímetro, a dica de quanto
 *   falta pra próxima faixa do Radar e as duas referências (Tabela FIPE e Recomendado).
 *   Dois preços (10/12/2026): o preço do cliente (o que o dono do carro pede) e o preço de venda (o
 *   que o comprador vê). O funcionário digita só o do cliente (e vê só a FIPE de referência); o dono
 *   da loja digita os dois, com o velocímetro e o Recomendado no de venda e a margem entre eles.
 * Contexto: VehicleWizard (último passo no cadastro e na edição).
 * Regras importantes: as faixas e a conta do % são as do Radar (FAIXAS_FIPE, diffFipe, precoAteFaixa
 *   em @/lib/faixas-fipe). Sem FIPE (modelo fora da tabela) não há velocímetro nem dica: só o preço.
 *   O recomendado vem do backend (POST /pricing/recommend); "Usar" só copia o valor pra caixa. Sem
 *   anúncios parecidos ainda, ele é uma faixa pela FIPE (25% a 30% abaixo, 10/12/2026) e o "Usar"
 *   copia o de 25%.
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
  /** A faixa pela FIPE (só quando ainda há poucos parecidos): 25% a 30% abaixo, desde 10/12/2026. */
  faixa?: { minCents: number; maxCents: number; minPercent: number; maxPercent: number };
}

export interface PassoPrecoProps {
  /** Dono da loja (lojista/admin): digita os dois preços. Funcionário: só o do cliente. */
  donoDoPreco: boolean;
  /** Preço do cliente, em reais. */
  clientePrecoReais: number | "";
  onClientePreco: (v: number | "") => void;
  /** Preço de venda (o que o comprador vê), em reais. Só o dono. */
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

/** A caixa "R$ ___" (grande no preço principal, menor no do cliente quando o dono digita os dois). */
function CaixaDePreco({
  valor,
  onValor,
  rotulo,
  menor = false,
  autoFocus = false,
}: {
  valor: number | "";
  onValor: (v: number | "") => void;
  rotulo: string;
  menor?: boolean;
  autoFocus?: boolean;
}): JSX.Element {
  return (
    <label className={`cad-preco-caixa${menor ? " menor" : ""}`}>
      <span className="cad-preco-rs">R$</span>
      <input
        className="cad-preco-campo"
        inputMode="numeric"
        placeholder="0"
        autoFocus={autoFocus}
        aria-label={`${rotulo}, em reais`}
        value={valor === "" || valor == null ? "" : valor.toLocaleString("pt-BR")}
        onChange={(e) => {
          const d = e.target.value.replace(/\D/g, "");
          onValor(d ? parseInt(d, 10) : "");
        }}
      />
    </label>
  );
}

export function PassoPreco({
  donoDoPreco,
  clientePrecoReais,
  onClientePreco,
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
  const clienteCents = typeof clientePrecoReais === "number" ? reaisToCents(clientePrecoReais) : 0;
  const margem = precoCents > 0 && clienteCents > 0 ? precoCents - clienteCents : null;

  const refFipe = (
    <div className="cad-ref cad-ref-fipe">
      <span className="cad-ref-rot">Tabela FIPE</span>
      <strong className="cad-ref-valor">{temFipe ? `R$ ${brl(fipeCents)}` : "—"}</strong>
      <span className="cad-ref-pe">
        {temFipe ? "referência oficial" : "esse modelo não tem FIPE"}
      </span>
    </div>
  );

  // Funcionário: só o preço do cliente, com a FIPE de referência (o de venda é do dono da loja).
  if (!donoDoPreco) {
    return (
      <div className="cad-preco">
        <div className="cad-preco-bloco">
          <span className="cad-preco-rot">Preço do cliente</span>
          <div className="cad-preco-linha sem-fipe">
            <CaixaDePreco
              valor={clientePrecoReais}
              onValor={onClientePreco}
              rotulo="Preço do cliente"
              autoFocus
            />
          </div>
        </div>
        <div className="cad-refs cad-refs-uma">{refFipe}</div>
      </div>
    );
  }

  return (
    <div className="cad-preco">
      <div className="cad-preco-bloco">
        <span className="cad-preco-rot">Preço do cliente</span>
        <CaixaDePreco
          valor={clientePrecoReais}
          onValor={onClientePreco}
          rotulo="Preço do cliente"
          menor
          autoFocus
        />
      </div>
      <div className="cad-preco-bloco">
        <span className="cad-preco-rot">
          Preço de venda
          {margem !== null && (
            <span className={`cad-margem${margem < 0 ? " negativa" : ""}`}>
              Margem {margem < 0 ? "−" : ""}R$ {brl(Math.abs(margem))}
            </span>
          )}
        </span>
        <div className={`cad-preco-linha${temFipe ? "" : " sem-fipe"}`}>
          <CaixaDePreco valor={precoReais} onValor={onPreco} rotulo="Preço de venda" />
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
      </div>

      <div className="cad-refs">
        {refFipe}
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
          <strong className={`cad-ref-valor${recomendado?.faixa ? " cad-ref-valor-faixa" : ""}`}>
            {recCarregando
              ? "Calculando…"
              : recomendado && recomendado.priceCents > 0
                ? recomendado.faixa
                  ? `R$ ${brl(recomendado.faixa.minCents)} a ${brl(recomendado.faixa.maxCents)}`
                  : `R$ ${brl(recomendado.priceCents)}`
                : "—"}
          </strong>
          {!recCarregando && recomendado && recomendado.priceCents > 0 && (
            <span className="cad-ref-pe">
              {recomendado.source === "comparables"
                ? `com base em ${recomendado.sampleSize} ${recomendado.sampleSize === 1 ? "anúncio parecido" : "anúncios parecidos"}`
                : recomendado.faixa
                  ? `${Math.abs(recomendado.faixa.maxPercent)}% a ${Math.abs(recomendado.faixa.minPercent)}% abaixo da FIPE · poucos parecidos ainda`
                  : `${Math.abs(recomendado.diffPercent)}% abaixo da FIPE · poucos parecidos ainda`}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
