/**
 * Numeros
 *
 * Propósito: Faixa preta com os números em odômetro.
 * Contexto: seção da landing da Flashcar (features/flashcar/landing), portada do quadro "Landing final" do canvas de design.
 * Regras importantes: só apresentação; estados (7) e cidades (30+) são os números que o dono passou em 14/12/2026;
 *   marcas e lojas ainda vêm do desenho aprovado.
 * A11y: links e botões reais; imagens decorativas com alt vazio; animações somem com "reduzir movimento".
 */

import { Odometro } from "./Odometro";

export function Numeros(): JSX.Element {
  return (
    <div className="an" data-an="numeros">
      <section className="fc-nume-sectio1">
        <div className="lv-wrap lv-sec lv-grid2 fc-nume-lv2">
          <div className="fc-nume-div3">
            <span className="fc-nume-span4">
              <Odometro valor="7" />
            </span>
            <span className="rv rv-up fc-nume-rv5">estados atendidos</span>
          </div>
          <div className="fc-nume-div3">
            <span className="fc-nume-span6">
              <Odometro valor="30+" />
            </span>
            <span className="rv rv-up fc-nume-rv7">cidades no Brasil</span>
          </div>
          <div className="fc-nume-div3">
            <span className="fc-nume-span6">
              <Odometro valor="107" />
            </span>
            <span className="rv rv-up fc-nume-rv8">marcas no catálogo</span>
          </div>
          <div className="fc-nume-div3">
            <span className="fc-nume-span4">
              <Odometro valor="100%" />
            </span>
            <span className="rv rv-up fc-nume-rv9">lojas verificadas</span>
          </div>
        </div>
      </section>
    </div>
  );
}
