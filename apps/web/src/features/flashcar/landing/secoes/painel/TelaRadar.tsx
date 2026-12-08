/**
 * TelaRadar
 *
 * Propósito: Tela "Radar" do painel: radar vermelho girando com os pontos piscando e os carros chegando como avisos.
 * Contexto: seção da landing da Flashcar (features/flashcar/landing), portada do quadro "Landing final" do canvas de design.
 * Regras importantes: só apresentação; textos e números de exemplo vêm do desenho aprovado (trocar pelos reais quando houver).
 * A11y: links e botões reais; imagens decorativas com alt vazio; animações somem com "reduzir movimento".
 */

import Image from "next/image";

import imgHb20 from "../../../assets/hb20.jpg";
import imgOnix from "../../../assets/onix.jpg";
import imgPolo from "../../../assets/polo.jpg";
import imgTcross from "../../../assets/tcross.jpg";

import { Odometro } from "../Odometro";

export function TelaRadar(): JSX.Element {
  return (
    <div className="an" data-an="pnt1">
      <div className="rv rv-up fc-telar-rv1">
        <div className="fc-telar-div2">
          <span className="fc-telar-span3">
            <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true" data-ic="radar">
              <path d="M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0z" fill="#F3A9A6" />
              <path d="M10.4 12a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0z" fill="#B32424" />
              <path
                d="M7.4 12a4.6 4.6 0 1 0 9.2 0a4.6 4.6 0 1 0 -9.2 0M12 12l5.8-5.8"
                fill="none"
                stroke="#B32424"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="fc-telar-span4">Radar</span>
          </span>
          <div className="pn2-tela fc-telar-pn25">
            <div className="fc-telar-div6">
              <span className="fc-telar-span7" aria-hidden="true">
                <span className="fc-telar-span8" />
                <span className="fc-telar-span9" />
                <span className="fc-telar-span10" />
                <span className="rd-sweep fc-telar-rd11" />
                <span className="rd-mao fc-telar-rd12" />
                <span className="rd-blip fc-telar-rd13" />
                <span className="rd-blip fc-telar-rd14" />
                <span className="rd-blip fc-telar-rd15" />
              </span>
              <span className="fc-telar-span16">
                <span className="fc-telar-span17">
                  <Odometro valor="128" />
                </span>
                <span className="fc-telar-span18">carros abaixo da FIPE</span>
                <span className="fc-telar-span19">
                  <span className="rd-vivo fc-telar-rd20" />
                  ao vivo
                </span>
              </span>
            </div>
            <div className="fc-telar-div21">
              <div className="rd-row rv fc-telar-rd22">
                <span className="fc-telar-span23">
                  <Image className="fc-telar-img24" src={imgPolo} alt="Volkswagen Polo" />
                </span>
                <span className="fc-telar-span25">
                  <span className="fc-telar-span26">Polo Highline</span>
                  <span className="fc-telar-span27">Blumenau, SC</span>
                </span>
                <span className="pn-preco fc-telar-pn28">R$ 68.900</span>
                <span className="fc-telar-span29">-14%</span>
              </div>
              <div className="rd-row rv fc-telar-rd30">
                <span className="fc-telar-span23">
                  <Image className="fc-telar-img24" src={imgHb20} alt="Hyundai HB20" />
                </span>
                <span className="fc-telar-span25">
                  <span className="fc-telar-span26">HB20 Platinum</span>
                  <span className="fc-telar-span27">Joinville, SC</span>
                </span>
                <span className="pn-preco fc-telar-pn28">R$ 71.500</span>
                <span className="fc-telar-span29">-11%</span>
              </div>
              <div className="rd-row rv fc-telar-rd31">
                <span className="fc-telar-span23">
                  <Image className="fc-telar-img24" src={imgOnix} alt="Chevrolet Onix" />
                </span>
                <span className="fc-telar-span25">
                  <span className="fc-telar-span26">Onix LTZ</span>
                  <span className="fc-telar-span27">Itajaí, SC</span>
                </span>
                <span className="pn-preco fc-telar-pn28">R$ 62.400</span>
                <span className="fc-telar-span29">-12%</span>
              </div>
              <div className="rd-row rv pn-m-hide fc-telar-rd32">
                <span className="fc-telar-span23">
                  <Image className="fc-telar-img24" src={imgTcross} alt="Volkswagen T-Cross" />
                </span>
                <span className="fc-telar-span25">
                  <span className="fc-telar-span26">T-Cross 200 TSI</span>
                  <span className="fc-telar-span27">Curitiba, PR</span>
                </span>
                <span className="pn-preco fc-telar-pn28">R$ 98.900</span>
                <span className="fc-telar-span29">-10%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
