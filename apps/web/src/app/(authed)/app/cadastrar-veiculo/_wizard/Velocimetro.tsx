/**
 * Velocimetro
 *
 * Propósito: o termômetro do preço no cadastro de veículo — um marcador de painel de carro com a
 *   agulha no preço e as faixas do Radar (acima da FIPE, abaixo, bem abaixo, Oportunidade).
 * Contexto: passo Preço do cadastro (PassoPreco). Escolhido no quadro em 08/12 ("Termômetro 1").
 * Regras importantes: as faixas vêm de FAIXAS_FIPE (@/lib/faixas-fipe), as mesmas do backend. A escala vai
 *   de 10% acima da FIPE (esquerda) a 30% abaixo (direita); fora disso a agulha encosta na ponta.
 * Performance: SVG puro; a agulha gira por CSS (transform), sem recalcular o desenho.
 * A11y: role="img" com a posição em texto; o número embaixo repete a mesma coisa (aria-hidden).
 */
"use client";

import { FAIXAS_FIPE } from "@/lib/faixas-fipe";

const ESQ = 10; // ponta da esquerda: 10% acima da FIPE
const DIR = -30; // ponta da direita: 30% abaixo
const CX = 150;
const CY = 150;
const RAIO = 118;
const LARGURA = 28;
const VAO = 0.005; // fresta branca entre as faixas

const fracao = (v: number): number => (ESQ - Math.max(DIR, Math.min(ESQ, v))) / (ESQ - DIR);
const ponto = (raio: number, f: number): [number, number] => {
  const t = Math.PI * (1 - f);
  return [CX + raio * Math.cos(t), CY - raio * Math.sin(t)];
};
const arco = (f0: number, f1: number): string => {
  const [x0, y0] = ponto(RAIO, f0);
  const [x1, y1] = ponto(RAIO, f1);
  return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${RAIO} ${RAIO} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
};

const FAIXAS = [
  { de: ESQ, ate: 0, cor: "#F3A9A6" },
  { de: 0, ate: FAIXAS_FIPE.bemAbaixo, cor: "#E3E0D9" },
  { de: FAIXAS_FIPE.bemAbaixo, ate: FAIXAS_FIPE.oportunidade, cor: "#FCE61E" },
  { de: FAIXAS_FIPE.oportunidade, ate: DIR, cor: "#5FB239" },
];
const MARCAS = [
  { v: 0, txt: "FIPE" },
  { v: FAIXAS_FIPE.bemAbaixo, txt: `${FAIXAS_FIPE.bemAbaixo}%` },
  { v: FAIXAS_FIPE.oportunidade, txt: `${FAIXAS_FIPE.oportunidade}%` },
];

export interface VelocimetroProps {
  /** Diferença % pra FIPE (negativo = abaixo); null = ainda sem preço. */
  diff: number | null;
}

export function Velocimetro({ diff }: VelocimetroProps): JSX.Element {
  const leitura = diff === null ? "—" : diff > 0 ? `+${diff}%` : `${diff}%`;
  const legenda =
    diff === null
      ? "sem preço ainda"
      : diff < 0
        ? "abaixo da FIPE"
        : diff > 0
          ? "acima da FIPE"
          : "na FIPE";

  return (
    <div className="cad-velo">
      <svg
        viewBox="0 -8 300 180"
        role="img"
        aria-label={
          diff === null
            ? "Velocímetro do preço, sem preço ainda"
            : `Velocímetro do preço: ${leitura} ${legenda}`
        }
      >
        {FAIXAS.map((f, i) => (
          <path
            key={f.cor}
            d={arco(
              fracao(f.de) + (i ? VAO : 0),
              fracao(f.ate) - (i < FAIXAS.length - 1 ? VAO : 0),
            )}
            fill="none"
            stroke={f.cor}
            strokeWidth={LARGURA}
          />
        ))}
        {MARCAS.map((m) => {
          const [x, y] = ponto(RAIO + LARGURA / 2 + 16, fracao(m.v));
          return (
            <text
              key={m.txt}
              x={x.toFixed(1)}
              y={(y + 4.5).toFixed(1)}
              textAnchor="middle"
              className="cad-velo-marca"
            >
              {m.txt}
            </text>
          );
        })}
        {diff !== null && (
          // desenhada apontando pra ponta da esquerda; o giro leva até o preço
          <line
            className="cad-velo-agulha"
            x1={CX}
            y1={CY}
            x2={CX - (RAIO - 6)}
            y2={CY}
            style={{ transform: `rotate(${(fracao(diff) * 180).toFixed(2)}deg)` }}
          />
        )}
        <circle cx={CX} cy={CY} r={15} fill="#121212" stroke="#FCE61E" strokeWidth={5} />
      </svg>
      <span className="cad-velo-num" aria-hidden="true">
        {leitura}
      </span>
      <span className="cad-velo-leg" aria-hidden="true">
        {legenda}
      </span>
    </div>
  );
}
