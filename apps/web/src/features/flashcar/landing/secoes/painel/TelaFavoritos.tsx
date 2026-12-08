/**
 * TelaFavoritos
 *
 * Propósito: Tela "Favoritos" do painel: quatro carros salvos com os corações batendo.
 * Contexto: seção da landing da Flashcar (features/flashcar/landing), portada do quadro "Landing final" do canvas de design.
 * Regras importantes: só apresentação; textos e números de exemplo vêm do desenho aprovado (trocar pelos reais quando houver).
 * A11y: links e botões reais; imagens decorativas com alt vazio; animações somem com "reduzir movimento".
 */

import Image from "next/image";

import imgCorolla from "../../../assets/corolla.jpg";
import imgHb20 from "../../../assets/hb20.jpg";
import imgKicks from "../../../assets/kicks.jpg";
import imgTcross from "../../../assets/tcross.jpg";

export function TelaFavoritos(): JSX.Element {
  return (
    <div className="an" data-an="pnt2">
      <div className="rv rv-up fc-telaf-rv1">
        <div className="fc-telaf-div2">
          <span className="fc-telaf-span3">
            <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true" data-ic="heart">
              <path
                d="M12 20.5s-8.5-5-8.5-11.2A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 8.5 2.7c0 6.2-8.5 11.2-8.5 11.2z"
                fill="#F3A9A6"
              />
              <path
                d="M7.6 9.2a2.2 2.2 0 0 1 2-1.6"
                fill="none"
                stroke="#B32424"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="fc-telaf-span4">Favoritos</span>
          </span>
          <div className="pn2-tela fc-telaf-pn25">
            <span className="fc-telaf-span6">9 carros salvos</span>
            <div className="fc-telaf-div7">
              <div className="fc-telaf-div8">
                <span className="fc-telaf-span9">
                  <span className="fc-telaf-span10">
                    <Image className="fc-telaf-img11" src={imgCorolla} alt="Toyota Corolla" />
                  </span>
                  <span className="pn-cor rv fc-telaf-pn12">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                      data-ic="heart"
                    >
                      <path
                        d="M12 20.5s-8.5-5-8.5-11.2A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 8.5 2.7c0 6.2-8.5 11.2-8.5 11.2z"
                        fill="#F3A9A6"
                      />
                      <path
                        d="M7.6 9.2a2.2 2.2 0 0 1 2-1.6"
                        fill="none"
                        stroke="#B32424"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                </span>
                <span className="fc-telaf-span13">Corolla XEi</span>
                <span className="fc-telaf-span14">
                  <span className="fc-telaf-span13">R$ 98.400</span>
                  <span className="fc-telaf-span15">-11%</span>
                </span>
              </div>
              <div className="fc-telaf-div8">
                <span className="fc-telaf-span9">
                  <span className="fc-telaf-span10">
                    <Image className="fc-telaf-img11" src={imgKicks} alt="Nissan Kicks" />
                  </span>
                  <span className="pn-cor rv fc-telaf-pn16">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                      data-ic="heart"
                    >
                      <path
                        d="M12 20.5s-8.5-5-8.5-11.2A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 8.5 2.7c0 6.2-8.5 11.2-8.5 11.2z"
                        fill="#F3A9A6"
                      />
                      <path
                        d="M7.6 9.2a2.2 2.2 0 0 1 2-1.6"
                        fill="none"
                        stroke="#B32424"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                </span>
                <span className="fc-telaf-span13">Kicks SV</span>
                <span className="fc-telaf-span14">
                  <span className="fc-telaf-span13">R$ 84.700</span>
                  <span className="fc-telaf-span15">-10%</span>
                </span>
              </div>
              <div className="pn-m-hide fc-telaf-pn17">
                <div className="fc-telaf-div8">
                  <span className="fc-telaf-span9">
                    <span className="fc-telaf-span10">
                      <Image className="fc-telaf-img11" src={imgTcross} alt="Volkswagen T-Cross" />
                    </span>
                    <span className="pn-cor rv fc-telaf-pn18">
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        data-ic="heart"
                      >
                        <path
                          d="M12 20.5s-8.5-5-8.5-11.2A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 8.5 2.7c0 6.2-8.5 11.2-8.5 11.2z"
                          fill="#F3A9A6"
                        />
                        <path
                          d="M7.6 9.2a2.2 2.2 0 0 1 2-1.6"
                          fill="none"
                          stroke="#B32424"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                  </span>
                  <span className="fc-telaf-span13">T-Cross</span>
                  <span className="fc-telaf-span14">
                    <span className="fc-telaf-span13">R$ 98.900</span>
                    <span className="fc-telaf-span15">-10%</span>
                  </span>
                </div>
                <div className="fc-telaf-div8">
                  <span className="fc-telaf-span9">
                    <span className="fc-telaf-span10">
                      <Image className="fc-telaf-img11" src={imgHb20} alt="Hyundai HB20" />
                    </span>
                    <span className="pn-cor rv fc-telaf-pn19">
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        data-ic="heart"
                      >
                        <path
                          d="M12 20.5s-8.5-5-8.5-11.2A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 8.5 2.7c0 6.2-8.5 11.2-8.5 11.2z"
                          fill="#F3A9A6"
                        />
                        <path
                          d="M7.6 9.2a2.2 2.2 0 0 1 2-1.6"
                          fill="none"
                          stroke="#B32424"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                  </span>
                  <span className="fc-telaf-span13">HB20</span>
                  <span className="fc-telaf-span14">
                    <span className="fc-telaf-span13">R$ 71.500</span>
                    <span className="fc-telaf-span15">-11%</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
