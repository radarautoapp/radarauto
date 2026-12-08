/**
 * CenaHilux
 *
 * Propósito: A cena da Hilux: sol amarelo com o ícone $⚡ atrás, órbita do radar, brilhos, faróis que piscam e o selo girando.
 * Contexto: seção da landing da Flashcar (features/flashcar/landing), portada do quadro "Landing final" do canvas de design.
 * Regras importantes: só apresentação; textos e números de exemplo vêm do desenho aprovado (trocar pelos reais quando houver).
 * A11y: links e botões reais; imagens decorativas com alt vazio; animações somem com "reduzir movimento".
 */

import Image from "next/image";

import imgIcone from "../assets/icone.png";
import imgRecorteHilux from "../assets/recorte-hilux.png";

export function CenaHilux(): JSX.Element {
  return (
    <div className="pq1-cena fc-cenah-pq11">
      <svg
        className="pq1-enfeite pq1-fundo rv pq1-px fc-cenah-pq12"
        viewBox="0 0 900 650"
        aria-hidden="true"
      >
        <g className="pq1-orbita">
          <circle
            cx="450"
            cy="290"
            r="290"
            fill="none"
            stroke="#DC3B3B"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeDasharray="0.1 11"
            opacity="0.7"
          />
          <circle cx="212.4" cy="123.7" r="7" fill="#DC3B3B" />
          <circle
            className="pq1-pulso"
            cx="212.4"
            cy="123.7"
            r="14"
            fill="#DC3B3B"
            opacity="0.16"
          />
          <circle cx="350.8" cy="17.5" r="6" fill="#FCE61E" stroke="#121212" strokeWidth="2" />
          <circle cx="558.6" cy="21.1" r="4.5" fill="#121212" />
        </g>
        <g className="pq1-m-off pq1-rastro" strokeLinecap="round" strokeWidth="7">
          <path d="M14 422H66" stroke="#DC3B3B" />
          <path d="M30 446H70" stroke="#121212" />
          <path d="M2 470H58" stroke="#DC3B3B" opacity="0.45" />
        </g>
        <path
          className="pq1-tw fc-cenah-pq13"
          d="M812 54Q812 78 836 78Q812 78 812 102Q812 78 788 78Q812 78 812 54Z"
          fill="#DC3B3B"
        />
        <g className="pq1-m-off">
          <path
            className="pq1-tw fc-cenah-pq14"
            d="M846 113Q846 124 857 124Q846 124 846 135Q846 124 835 124Q846 124 846 113Z"
            fill="#FCE61E"
            stroke="#121212"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </g>
        <path
          className="pq1-tw fc-cenah-pq15"
          d="M120 57Q120 70 133 70Q120 70 120 83Q120 70 107 70Q120 70 120 57Z"
          fill="#FCE61E"
          stroke="#121212"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <g className="pq1-flut fc-cenah-pq16">
          <g transform="translate(150 300) rotate(-14) scale(2.000) translate(-12 -12)">
            <path
              d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"
              fill="#FCE61E"
              stroke="#121212"
              strokeWidth="1.00"
              strokeLinejoin="round"
            />
          </g>
        </g>
        <g className="pq1-m-off">
          <g className="pq1-flut fc-cenah-pq17">
            <g transform="translate(842 318) rotate(16) scale(1.700) translate(-12 -12)">
              <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" fill="#DC3B3B" />
            </g>
          </g>
        </g>
      </svg>
      <span className="pq1-sol rv pq1-px fc-cenah-pq18" aria-hidden="true" />
      <span className="pq1-meio rv pq1-px fc-cenah-pq19" aria-hidden="true" />
      <Image
        className="pq1-logo rv pq1-px fc-cenah-pq110"
        src={imgIcone}
        alt=""
        aria-hidden="true"
      />
      <span className="pq1-sombra rv pq1-px fc-cenah-pq111" aria-hidden="true" />
      <Image
        className="pq1-carro rv pq1-px fc-cenah-pq112"
        src={imgRecorteHilux}
        alt="Toyota Hilux"
      />
      <span className="pq1-farol pq1-px fc-cenah-pq113" aria-hidden="true" />
      <span className="pq1-farol pq1-px fc-cenah-pq114" aria-hidden="true" />
      <span className="pq1-farol pq1-px fc-cenah-pq115" aria-hidden="true" />
      <span className="pq1-farol pq1-px fc-cenah-pq116" aria-hidden="true" />
      <svg
        className="pq1-enfeite pq1-frente rv pq1-px fc-cenah-pq117"
        viewBox="0 0 900 650"
        aria-hidden="true"
      >
        <g className="pq1-glint fc-cenah-pq118">
          <circle cx="477.8" cy="311.0" r="16" fill="#FFFFFF" opacity="0.35" />
          <path
            d="M478 294Q478 311 495 311Q478 311 478 328Q478 311 461 311Q478 311 478 294Z"
            fill="#FFFFFF"
          />
        </g>
        <g className="pq1-glint fc-cenah-pq16">
          <path
            d="M631 414Q631 425 642 425Q631 425 631 436Q631 425 620 425Q631 425 631 414Z"
            fill="#FFFFFF"
          />
        </g>
      </svg>
      <svg className="pq1-selo rv pq1-px fc-cenah-pq119" viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r="54" fill="#DC3B3B" />
        <circle
          cx="60"
          cy="60"
          r="50"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1"
          strokeDasharray="2 4"
          opacity="0.6"
        />
        <g fill="#FFFFFF" fontFamily="Open Sans, sans-serif" fontWeight="800" fontSize="10.5">
          <text x="60" y="22.5" textAnchor="middle" transform="rotate(0.00 60 60)">
            G
          </text>
          <text x="60" y="22.5" textAnchor="middle" transform="rotate(10.59 60 60)">
            A
          </text>
          <text x="60" y="22.5" textAnchor="middle" transform="rotate(21.18 60 60)">
            R
          </text>
          <text x="60" y="22.5" textAnchor="middle" transform="rotate(31.76 60 60)">
            I
          </text>
          <text x="60" y="22.5" textAnchor="middle" transform="rotate(42.35 60 60)">
            M
          </text>
          <text x="60" y="22.5" textAnchor="middle" transform="rotate(52.94 60 60)">
            P
          </text>
          <text x="60" y="22.5" textAnchor="middle" transform="rotate(63.53 60 60)">
            E
          </text>
          <text x="60" y="22.5" textAnchor="middle" transform="rotate(84.71 60 60)">
            •
          </text>
          <text x="60" y="22.5" textAnchor="middle" transform="rotate(105.88 60 60)">
            C
          </text>
          <text x="60" y="22.5" textAnchor="middle" transform="rotate(116.47 60 60)">
            O
          </text>
          <text x="60" y="22.5" textAnchor="middle" transform="rotate(127.06 60 60)">
            M
          </text>
          <text x="60" y="22.5" textAnchor="middle" transform="rotate(137.65 60 60)">
            P
          </text>
          <text x="60" y="22.5" textAnchor="middle" transform="rotate(148.24 60 60)">
            R
          </text>
          <text x="60" y="22.5" textAnchor="middle" transform="rotate(158.82 60 60)">
            E
          </text>
          <text x="60" y="22.5" textAnchor="middle" transform="rotate(180.00 60 60)">
            A
          </text>
          <text x="60" y="22.5" textAnchor="middle" transform="rotate(190.59 60 60)">
            B
          </text>
          <text x="60" y="22.5" textAnchor="middle" transform="rotate(201.18 60 60)">
            A
          </text>
          <text x="60" y="22.5" textAnchor="middle" transform="rotate(211.76 60 60)">
            I
          </text>
          <text x="60" y="22.5" textAnchor="middle" transform="rotate(222.35 60 60)">
            X
          </text>
          <text x="60" y="22.5" textAnchor="middle" transform="rotate(232.94 60 60)">
            O
          </text>
          <text x="60" y="22.5" textAnchor="middle" transform="rotate(254.12 60 60)">
            D
          </text>
          <text x="60" y="22.5" textAnchor="middle" transform="rotate(264.71 60 60)">
            A
          </text>
          <text x="60" y="22.5" textAnchor="middle" transform="rotate(285.88 60 60)">
            F
          </text>
          <text x="60" y="22.5" textAnchor="middle" transform="rotate(296.47 60 60)">
            I
          </text>
          <text x="60" y="22.5" textAnchor="middle" transform="rotate(307.06 60 60)">
            P
          </text>
          <text x="60" y="22.5" textAnchor="middle" transform="rotate(317.65 60 60)">
            E
          </text>
          <text x="60" y="22.5" textAnchor="middle" transform="rotate(338.82 60 60)">
            •
          </text>
        </g>
        <g className="pq1-contra">
          <g transform="rotate(86 60 60)">
            <g transform="translate(60 60) rotate(0) scale(1.700) translate(-12 -12)">
              <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" fill="#FCE61E" />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}
