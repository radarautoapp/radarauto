/**
 * Faixa
 *
 * Propósito: faixa amarela do topo com os achados (modelo + desconto na FIPE) correndo sem parar.
 * Contexto: usada no Topo da landing da Flashcar, logo abaixo da foto.
 * Regras importantes: os achados são de exemplo (iguais ao desenho aprovado); o 2º grupo é cópia
 *   escondida do leitor de tela só para a volta ficar contínua.
 * Performance: anima só com transform (translate), sem JS; para ao passar o mouse.
 * A11y: o 2º grupo tem aria-hidden; ícone decorativo com alt vazio.
 */
import Image from "next/image";

import imgIcone from "../../assets/icone.png";

const ACHADOS = [
  "Polo −14% FIPE",
  "HB20 −11% FIPE",
  "Onix −12% FIPE",
  "T-Cross −10% FIPE",
  "Corolla −11% FIPE",
  "Kicks −10% FIPE",
];
/* 12 itens por grupo: o grupo fica mais largo que telas grandes e a volta não abre buraco. */
const GRUPO = [...ACHADOS, ...ACHADOS];

export function Faixa(): JSX.Element {
  return (
    <div className="lv-faixa fc-faixa">
      <div className="lv-faixa-t fc-faixa-trilho">
        {[0, 1].map((g) => (
          <div key={g} className="fc-faixa-grupo" aria-hidden={g === 1 ? true : undefined}>
            {GRUPO.map((t, i) => (
              <span key={i} className="fc-faixa-item">
                {t}
                <Image className="fc-faixa-ic" src={imgIcone} alt="" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
