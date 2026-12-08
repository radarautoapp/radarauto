/**
 * TelaCompras
 *
 * Propósito: Tela "Compras" do painel: economia do mês em odômetro e as compras chegando.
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

export function TelaCompras(): JSX.Element {
  return (
    <div className="an" data-an="pnt3">
      <div className="rv rv-up fc-telac-rv1">
        <div className="fc-telac-div2">
          <span className="fc-telac-span3">
            <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true" data-ic="money">
              <path d="M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0z" fill="#F3A9A6" />
              <path
                d="M15 8.6c-.5-1.2-1.6-1.9-3-1.9-1.8 0-3 .9-3 2.2 0 3.1 6 1.9 6 5.2 0 1.4-1.3 2.4-3.1 2.4-1.6 0-2.8-.7-3.3-1.9M12 5v14"
                fill="none"
                stroke="#B32424"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="fc-telac-span4">Compras</span>
          </span>
          <div className="pn2-tela fc-telac-pn25">
            <div className="fc-telac-div6">
              <span className="fc-telac-span7">Economia em dezembro</span>
              <span className="fc-telac-span8">
                R$ <Odometro valor="38" /> mil
              </span>
              <span className="fc-telac-span9">abaixo da FIPE, em 4 compras</span>
            </div>
            <div className="fc-telac-div10">
              <div className="pn-compra rv fc-telac-pn11">
                <span className="fc-telac-span12">
                  <Image className="fc-telac-img13" src={imgPolo} alt="Volkswagen Polo" />
                </span>
                <span className="fc-telac-span14">
                  <span className="fc-telac-span15">Polo Highline 2023</span>
                  <span className="fc-telac-span16">Comprado em 05/12</span>
                </span>
                <span className="fc-telac-span17">−R$ 11 mil</span>
              </div>
              <div className="pn-compra rv fc-telac-pn18">
                <span className="fc-telac-span12">
                  <Image className="fc-telac-img13" src={imgOnix} alt="Chevrolet Onix" />
                </span>
                <span className="fc-telac-span14">
                  <span className="fc-telac-span15">Onix LTZ 2021</span>
                  <span className="fc-telac-span16">Comprado em 03/12</span>
                </span>
                <span className="fc-telac-span17">−R$ 8,5 mil</span>
              </div>
              <div className="pn-m-hide">
                <div className="pn-compra rv fc-telac-pn19">
                  <span className="fc-telac-span12">
                    <Image className="fc-telac-img13" src={imgTcross} alt="Volkswagen T-Cross" />
                  </span>
                  <span className="fc-telac-span14">
                    <span className="fc-telac-span15">T-Cross 200 TSI 2022</span>
                    <span className="fc-telac-span16">Comprado em 02/12</span>
                  </span>
                  <span className="fc-telac-span17">−R$ 9,7 mil</span>
                </div>
                <div className="pn-compra rv fc-telac-pn20">
                  <span className="fc-telac-span12">
                    <Image className="fc-telac-img13" src={imgHb20} alt="Hyundai HB20" />
                  </span>
                  <span className="fc-telac-span14">
                    <span className="fc-telac-span15">HB20 Platinum 2022</span>
                    <span className="fc-telac-span16">Comprado em 01/12</span>
                  </span>
                  <span className="fc-telac-span17">−R$ 8,8 mil</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
