"use client";

/**
 * ComoFunciona
 *
 * Propósito: "Como funciona": a barra 01 e os três cartões com carros (sobem em 3D, inclinam com o mouse).
 * Contexto: seção da landing da Flashcar (features/flashcar/landing), portada do quadro "Landing final" do canvas de design.
 * Regras importantes: só apresentação; textos e números de exemplo vêm do desenho aprovado (trocar pelos reais quando houver).
 * A11y: links e botões reais; imagens decorativas com alt vazio; animações somem com "reduzir movimento".
 */

import Image from "next/image";

import imgRecorteCorolla from "../../assets/recorte-corolla.png";
import imgRecorteHb20 from "../../assets/recorte-hb20.png";
import imgRecorteKicks from "../../assets/recorte-kicks.png";

export function ComoFunciona(): JSX.Element {
  const inclina = (e: React.MouseEvent<HTMLElement>): void => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--ry", `${(x * 14).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${(-y * 12).toFixed(2)}deg`);
    el.style.setProperty("--lx", `${((x + 0.5) * 100).toFixed(1)}%`);
    el.style.setProperty("--ly", `${((y + 0.5) * 100).toFixed(1)}%`);
  };
  const endireita = (e: React.MouseEvent<HTMLElement>): void => {
    e.currentTarget.style.setProperty("--rx", "0deg");
    e.currentTarget.style.setProperty("--ry", "0deg");
  };
  return (
    <section className="fc-como-sectio1" id="como-funciona">
      <div className="lv-wrap lv-sec fc-como-lv2">
        <div className="an" data-an="comocab">
          <div className="cfb-cab rv rv-up fc-como-cfb3">
            <div className="fc-como-div4">
              <h2 className="fc-como-h25">Como funciona</h2>
            </div>
            <span className="fc-como-span6">
              Do radar à sua loja, <span className="fc-como-span7">abaixo da FIPE.</span>
            </span>
          </div>
        </div>
        <div className="an" data-an="comoum">
          <div className="cfb-um rv rv-esq fc-como-cfb8">
            <span className="fc-como-span9">01</span>
            <span className="fc-como-span10">
              <span className="fc-como-span11">Cadastre sua loja</span>
              <span className="fc-como-span12">Conta criada e CNPJ verificado.</span>
            </span>
            <span className="cfb-ok rv rv-pop fc-como-cfb13">
              <span className="fc-como-span14">
                <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true" data-ic="check">
                  <path
                    d="M5 12.5l4.6 4.6L19 7.6"
                    fill="none"
                    stroke="#3D7A21"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                CNPJ verificado
              </span>
            </span>
          </div>
        </div>
        <div className="lv-grid fc-como-lv15">
          <div className="an cfb-folha" data-an="comoc1">
            <div
              className="cfb-card rv fc-como-cfb16"
              onMouseMove={inclina}
              onMouseLeave={endireita}
            >
              <span className="fc-como-span17" aria-hidden="true" />
              <span className="cfb-varre fc-como-cfb18" aria-hidden="true" />
              <span className="cfb-glare" aria-hidden="true" />
              <div className="cfb-ades rv fc-como-cfb19">
                <span className="fc-como-span20">-11% FIPE</span>
                <span className="fc-como-span21">
                  <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" data-ic="pin">
                    <path
                      d="M12 22s-7.5-6.6-7.5-12.5a7.5 7.5 0 0 1 15 0C19.5 15.4 12 22 12 22z"
                      fill="#F3A9A6"
                    />
                    <path d="M9 9.6a3 3 0 1 0 6 0a3 3 0 1 0 -6 0z" fill="#B32424" />
                  </svg>
                  Curitiba, PR
                </span>
              </div>
              <Image
                className="cfb-carro rv fc-como-cfb22"
                src={imgRecorteCorolla}
                alt="Toyota Corolla"
              />
              <div className="fc-como-div23">
                <span className="fc-como-span24">02</span>
                <span className="fc-como-span25">Ache no radar</span>
                <span className="fc-como-span26">Carros abaixo da FIPE no país todo.</span>
              </div>
            </div>
          </div>
          <div className="an cfb-folha" data-an="comoc2">
            <div
              className="cfb-card rv fc-como-cfb27"
              onMouseMove={inclina}
              onMouseLeave={endireita}
            >
              <span className="fc-como-span17" aria-hidden="true" />
              <span className="cfb-varre fc-como-cfb28" aria-hidden="true" />
              <span className="cfb-glare" aria-hidden="true" />
              <div className="cfb-ades rv fc-como-cfb29">
                <span className="fc-como-span30">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    data-ic="check"
                  >
                    <path
                      d="M5 12.5l4.6 4.6L19 7.6"
                      fill="none"
                      stroke="#3D7A21"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  Laudo aprovado
                </span>
              </div>
              <Image
                className="cfb-carro rv fc-como-cfb31"
                src={imgRecorteKicks}
                alt="Nissan Kicks"
              />
              <div className="fc-como-div23">
                <span className="fc-como-span24">03</span>
                <span className="fc-como-span25">Confira o laudo</span>
                <span className="fc-como-span26">Fotos e laudo antes de fechar.</span>
              </div>
            </div>
          </div>
          <div className="an cfb-folha" data-an="comoc3">
            <div
              className="cfb-card rv fc-como-cfb32"
              onMouseMove={inclina}
              onMouseLeave={endireita}
            >
              <span className="fc-como-span17" aria-hidden="true" />
              <span className="cfb-varre fc-como-cfb33" aria-hidden="true" />
              <span className="cfb-glare" aria-hidden="true" />
              <div className="cfb-ades rv fc-como-cfb34">
                <span className="cfb-carimbo rv fc-como-cfb35">Comprado</span>
              </div>
              <Image
                className="cfb-carro rv fc-como-cfb36"
                src={imgRecorteHb20}
                alt="Hyundai HB20"
              />
              <div className="fc-como-div23">
                <span className="fc-como-span24">04</span>
                <span className="fc-como-span25">Compre e leve</span>
                <span className="fc-como-span26">Direto pra sua loja.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
