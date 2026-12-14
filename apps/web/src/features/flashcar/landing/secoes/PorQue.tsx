"use client";

/**
 * PorQue
 *
 * Propósito: "Por que a Flashcar": a Hilux na frente do ícone, com as quatro chamadas.
 * Contexto: seção da landing da Flashcar (features/flashcar/landing), portada do quadro "Landing final" do canvas de design.
 * Regras importantes: só apresentação; textos e números de exemplo vêm do desenho aprovado (trocar pelos reais quando houver).
 * A11y: links e botões reais; imagens decorativas com alt vazio; animações somem com "reduzir movimento".
 */

import { CenaHilux } from "../../components/CenaHilux";

export function PorQue(): JSX.Element {
  const mexe = (e: React.MouseEvent<HTMLElement>): void => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    el.style.setProperty("--mx", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
    el.style.setProperty("--my", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
  };
  const solta = (e: React.MouseEvent<HTMLElement>): void => {
    e.currentTarget.style.setProperty("--mx", "0");
    e.currentTarget.style.setProperty("--my", "0");
  };
  return (
    <section className="fc-porq-sectio1">
      <div className="lv-wrap lv-sec fc-porq-lv2">
        <div className="an" data-an="pqcab">
          <div className="rv rv-up">
            <h2 className="fc-porq-h23">Tudo que sua loja precisa, num lugar só.</h2>
          </div>
        </div>
        <div className="an" data-an="pqcena">
          <div className="pq1-stage fc-porq-pq14" onMouseMove={mexe} onMouseLeave={solta}>
            <div className="pq1-palco fc-porq-pq15">
              <CenaHilux />
              <svg
                className="pq1-linhas rv fc-porq-pq16"
                width="1216"
                height="650"
                viewBox="0 0 1216 650"
                aria-hidden="true"
              >
                <path
                  d="M272 186 C 380 186, 429.2 251.6, 469.2 341.6"
                  fill="none"
                  stroke="#DC3B3B"
                  strokeWidth="2"
                  strokeDasharray="5 5"
                />
                <path
                  d="M272 592 C 312 592, 335.1 586.6, 335.1 526.6"
                  fill="none"
                  stroke="#DC3B3B"
                  strokeWidth="2"
                  strokeDasharray="5 5"
                />
                <path
                  d="M944 186 C 860 186, 850.0 291.8, 830.0 401.8"
                  fill="none"
                  stroke="#DC3B3B"
                  strokeWidth="2"
                  strokeDasharray="5 5"
                />
                <path
                  d="M944 592 C 920 592, 929.9 562.6, 929.9 512.6"
                  fill="none"
                  stroke="#DC3B3B"
                  strokeWidth="2"
                  strokeDasharray="5 5"
                />
                <circle
                  className="pq1-pt fc-porq-pq17"
                  cx="469.2"
                  cy="341.6"
                  r="7"
                  fill="#FFFFFF"
                  stroke="#DC3B3B"
                  strokeWidth="3"
                />
                <circle
                  className="pq1-pt fc-porq-pq18"
                  cx="335.1"
                  cy="526.6"
                  r="7"
                  fill="#FFFFFF"
                  stroke="#DC3B3B"
                  strokeWidth="3"
                />
                <circle
                  className="pq1-pt fc-porq-pq19"
                  cx="830.0"
                  cy="401.8"
                  r="7"
                  fill="#FFFFFF"
                  stroke="#DC3B3B"
                  strokeWidth="3"
                />
                <circle
                  className="pq1-pt fc-porq-pq110"
                  cx="929.9"
                  cy="512.6"
                  r="7"
                  fill="#FFFFFF"
                  stroke="#DC3B3B"
                  strokeWidth="3"
                />
              </svg>
            </div>
            <div className="pq1-calls">
              <div className="pq1-call rv fc-porq-pq111">
                <span className="fc-porq-span12">
                  <span className="fc-porq-span13">-11%</span>
                </span>
                <span className="fc-porq-span14">
                  <span className="fc-porq-span15">Abaixo da FIPE</span>
                  <span className="fc-porq-span16">O preço já comparado.</span>
                </span>
              </div>
              <div className="pq1-call rv fc-porq-pq117">
                <span className="fc-porq-span12">
                  <svg
                    width="30"
                    height="30"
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
                </span>
                <span className="fc-porq-span14">
                  <span className="fc-porq-span15">Laudo cautelar</span>
                  <span className="fc-porq-span16">Compre sabendo o estado.</span>
                </span>
              </div>
              <div className="pq1-call rv fc-porq-pq118">
                <span className="fc-porq-span12">
                  <svg
                    width="30"
                    height="30"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    data-ic="shield"
                  >
                    <path
                      d="M12 2.5l7.8 3v6.2c0 5.1-3.4 8.4-7.8 9.8-4.4-1.4-7.8-4.7-7.8-9.8V5.5z"
                      fill="#F3A9A6"
                    />
                    <path
                      d="M8.4 12l2.6 2.6 4.6-5"
                      fill="none"
                      stroke="#B32424"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <span className="fc-porq-span14">
                  <span className="fc-porq-span15">Lojas certificadas</span>
                  <span className="fc-porq-span16">Apenas lojas da rede.</span>
                </span>
              </div>
              <div className="pq1-call rv fc-porq-pq119">
                <span className="fc-porq-span12">
                  <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true" data-ic="pin">
                    <path
                      d="M12 22s-7.5-6.6-7.5-12.5a7.5 7.5 0 0 1 15 0C19.5 15.4 12 22 12 22z"
                      fill="#F3A9A6"
                    />
                    <path d="M9 9.6a3 3 0 1 0 6 0a3 3 0 1 0 -6 0z" fill="#B32424" />
                  </svg>
                </span>
                <span className="fc-porq-span14">
                  <span className="fc-porq-span15">Do Brasil todo</span>
                  <span className="fc-porq-span16">Curitiba, PR, no radar.</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
