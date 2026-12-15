/**
 * PassoPreco
 *
 * Propósito: o passo Preço do cadastro — a caixa grande do preço, o velocímetro, a dica de quanto
 *   falta pra próxima faixa do Radar e as duas referências (Tabela FIPE e Recomendado).
 *   Dois preços (10/12/2026): o preço do cliente (o que o dono do carro pede) e o preço de venda (o
 *   que o comprador vê). O funcionário digita só o do cliente; o dono da loja digita os dois, com o
 *   velocímetro e o Recomendado no de venda e a margem entre eles.
 *   Negociador (12/12/2026, pedido do Matheus): vê o preço sugerido de venda e a FIPE num bloco que
 *   recolhe — recolhido (o padrão), só o sugerido e o botão do olho (14/12/2026: sem o texto "Ver FIPE"); aberto, a FIPE pra ele conferir
 *   antes de apresentar o preço ao cliente (que pode estar olhando a tela).
 * Contexto: VehicleWizard (último passo no cadastro e na edição).
 * Regras importantes: as faixas e a conta do % são as do Radar (FAIXAS_FIPE, diffFipe, precoAteFaixa
 *   em @/lib/faixas-fipe). Sem FIPE (modelo fora da tabela) não há velocímetro nem dica: só o preço. Se a
 *   busca da FIPE falhou, diz isso e oferece "Tentar de novo" (15/12/2026; antes dizia que o modelo não tinha
 *   FIPE e o carro ficava sem ela pra sempre).
 *   O recomendado vem do backend (POST /pricing/recommend); "Usar" só copia o valor pra caixa. Sem
 *   anúncios parecidos ainda, ele é uma faixa pela FIPE (25% a 30% abaixo, 10/12/2026) e o "Usar"
 *   copia o de 25%.
 * A11y: o campo tem rótulo; a dica é texto comum; o botão "Usar" diz o valor que aplica.
 */
"use client";

import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";
import { diffFipe, FAIXAS_FIPE, precoAteFaixa } from "@/lib/faixas-fipe";
import { reaisDigitados } from "@/lib/reais";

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

/** A FIPE do carro: veio, está vindo, não deu pra buscar (tem "Tentar de novo") ou o modelo não tem. */
export type SituacaoFipe = "ok" | "carregando" | "falhou" | "sem";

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
  /** Negociador (12/12/2026): o bloco da FIPE aberto. Fica no cadastro, que também esconde a FIPE da
   *  prévia do card enquanto ele está fechado. */
  verFipe: boolean;
  onVerFipe: (aberto: boolean) => void;
  situacaoFipe: SituacaoFipe;
  onTentarFipe: () => void;
}

const TEXTO_DA_FIPE: Record<SituacaoFipe, string> = {
  ok: "referência oficial",
  carregando: "buscando na tabela…",
  falhou: "não deu pra buscar agora",
  sem: "esse modelo não tem FIPE",
};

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
        onChange={(e) => onValor(reaisDigitados(e.target.value))}
      />
    </label>
  );
}

/** O valor do Recomendado: a faixa (poucos parecidos) ou o preço dos parecidos. */
function textoDoRecomendado(recomendado: Recomendado | null, recCarregando: boolean): string {
  if (recCarregando) return "Calculando…";
  if (!recomendado || recomendado.priceCents <= 0) return "—";
  return recomendado.faixa
    ? `R$ ${brl(recomendado.faixa.minCents)} a ${brl(recomendado.faixa.maxCents)}`
    : `R$ ${brl(recomendado.priceCents)}`;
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
  verFipe,
  onVerFipe,
  situacaoFipe,
  onTentarFipe,
}: PassoPrecoProps): JSX.Element {
  const precoCents = typeof precoReais === "number" ? reaisToCents(precoReais) : 0;
  const temFipe = fipeCents > 0;
  const diff = temFipe && precoCents > 0 ? diffFipe(precoCents, fipeCents) : null;
  const proxima = diff === null ? undefined : PROXIMAS.find((p) => diff > p.alvo);
  const falta = proxima ? precoCents - precoAteFaixa(fipeCents, proxima.alvo) : 0;
  const clienteCents = typeof clientePrecoReais === "number" ? reaisToCents(clientePrecoReais) : 0;
  const margem = precoCents > 0 && clienteCents > 0 ? precoCents - clienteCents : null;

  const tentarFipe = situacaoFipe === "falhou" && (
    <button type="button" className="cad-ref-usar cad-ref-tentar" onClick={onTentarFipe}>
      Tentar de novo
    </button>
  );
  const valorDaFipe = (
    <>
      <strong className="cad-ref-valor">{temFipe ? `R$ ${brl(fipeCents)}` : "—"}</strong>
      <span className="cad-ref-pe" role={situacaoFipe === "falhou" ? "alert" : undefined}>
        {TEXTO_DA_FIPE[situacaoFipe]}
      </span>
    </>
  );
  const refFipe = (
    <div className="cad-ref cad-ref-fipe">
      <span className="cad-ref-cab">
        <span className="cad-ref-rot">Tabela FIPE</span>
        {tentarFipe}
      </span>
      {valorDaFipe}
    </div>
  );

  // Negociador: o preço do cliente; embaixo, o preço sugerido de venda e a FIPE que recolhe (12/12/2026).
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
        <div className="cad-refs cad-refs-uma">
          <div className="cad-ref cad-ref-rec cad-ref-negociador">
            <span className="cad-ref-cab">
              <span className="cad-ref-rot">
                <IconeDuo nome="bolt" tamanho={16} tom="amarelo" />
                Preço sugerido de venda
              </span>
              <button
                type="button"
                className="cad-ref-ver-fipe"
                aria-expanded={verFipe}
                aria-controls="cad-fipe-negociador"
                aria-label={verFipe ? "Esconder a FIPE" : "Ver a FIPE"}
                title={verFipe ? "Esconder a FIPE" : "Ver a FIPE"}
                onClick={() => onVerFipe(!verFipe)}
              >
                <IconeDuo nome={verFipe ? "eyeOff" : "eye"} tamanho={20} tom="tinta" />
              </button>
            </span>
            <strong className={`cad-ref-valor${recomendado?.faixa ? " cad-ref-valor-faixa" : ""}`}>
              {textoDoRecomendado(recomendado, recCarregando)}
            </strong>
            {/* sem a FIPE não há sugerido: se a busca falhou, o aviso aparece mesmo com a FIPE recolhida */}
            {situacaoFipe === "falhou" && !verFipe && (
              <span className="cad-ref-cab">
                <span className="cad-ref-pe" role="alert">
                  {TEXTO_DA_FIPE.falhou}
                </span>
                {tentarFipe}
              </span>
            )}
            {verFipe && (
              <div id="cad-fipe-negociador" className="cad-fipe-aberta">
                <span className="cad-ref-cab">
                  <span className="cad-ref-rot">Tabela FIPE</span>
                  {tentarFipe}
                </span>
                {valorDaFipe}
              </div>
            )}
          </div>
        </div>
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
            {textoDoRecomendado(recomendado, recCarregando)}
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
