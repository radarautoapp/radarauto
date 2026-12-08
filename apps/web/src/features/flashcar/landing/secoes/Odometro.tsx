/**
 * Odometro
 *
 * Propósito: número que roda como o odômetro de um carro quando a seção aparece na tela.
 * Contexto: faixa de números da landing, tela do Radar (128) e tela de Compras (R$ 38 mil).
 * Regras importantes: parado (sem animação) mostra o número final; a rolagem é só CSS
 *   (classe "on" no bloco pai, ligada pelo useRevelar).
 * A11y: o número real fica num texto só para leitor de tela; as colunas que giram são decorativas.
 */
import type { CSSProperties } from "react";

export type OdometroProps = {
  /** Texto do número como deve aparecer no fim (ex.: "5.571", "100%"). */
  valor: string;
};

const DIGITOS = Array.from({ length: 20 }, (_, i) => i % 10);

export function Odometro({ valor }: OdometroProps): JSX.Element {
  let posicao = 0;
  return (
    <span className="odo">
      <span className="sr">{valor}</span>
      <span className="odo-v" aria-hidden="true">
        {Array.from(valor).map((ch, i) => {
          if (!/\d/.test(ch)) {
            return (
              <span key={i} className="odo-s">
                {ch === " " ? <>&nbsp;</> : ch}
              </span>
            );
          }
          const k = posicao++;
          const coluna = {
            "--y": `-${10 + Number(ch)}em`,
            "--t": `${(1.5 + 0.22 * k).toFixed(2)}s`,
            "--d": `${(0.05 * k).toFixed(2)}s`,
          } as CSSProperties;
          return (
            <span key={i} className="odo-j">
              <span className="odo-c" style={coluna}>
                {DIGITOS.map((d, j) => (
                  <span key={j}>{d}</span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
