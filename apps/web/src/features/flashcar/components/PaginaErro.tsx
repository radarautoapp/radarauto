/**
 * PaginaErro
 *
 * Propósito: a página de erro da Flashcar — fundo vermelho, título grande e o radar do Radar com
 *   quatro carros e uma marca no meio ("404" quando a página não existe, "Ops!" quando algo quebra).
 * Contexto: usada em app/not-found.tsx (endereço que não existe), app/error.tsx (erro ao montar uma tela) e na
 *   moldura do painel quando não dá pra falar com a API ao abrir ((authed)/layout.tsx, 15/12/2026). Desenho
 *   aprovado: "Página de erro · A · Fora do radar" no canvas.
 * Regras importantes: só apresentação; os botões vêm de quem usa (links ou "Tentar de novo").
 *   Sem subtítulo: o título fica sozinho.
 * A11y: o radar é enfeite (aria-hidden); a logo leva pra página inicial; "reduzir movimento"
 *   para o giro e as ondas (flashcar.css).
 */
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import imgLogo from "../assets/logo.png";
import imgCorolla from "../assets/recorte-corolla.png";
import imgHb20 from "../assets/recorte-hb20.png";
import imgHilux from "../assets/recorte-hilux.png";
import imgKicks from "../assets/recorte-kicks.png";
import { openSans } from "../fonte";
import "../flashcar.css";

export type PaginaErroProps = {
  /** O que aparece no meio do radar ("404", "Ops!"). */
  marca: string;
  titulo: string;
  /** Os botões da página (use as classes fc-erro-botao e fc-erro-botao-linha). */
  children: ReactNode;
};

/** Os carros no radar: posição em % do radar, como no desenho. */
const CARROS: { img: StaticImageData; x: number; y: number }[] = [
  { img: imgKicks, x: 74, y: 25 },
  { img: imgHb20, x: 19, y: 62 },
  { img: imgCorolla, x: 68, y: 79 },
  { img: imgHilux, x: 29, y: 22 },
];

export function PaginaErro({ marca, titulo, children }: PaginaErroProps): JSX.Element {
  return (
    <main className={`fc-landing fc-erro ${openSans.variable}`}>
      <Link href="/" className="fc-erro-logo" aria-label="Flashcar — página inicial">
        <Image className="fc-erro-logo-img" src={imgLogo} alt="Flashcar" priority />
      </Link>
      <div className="fc-erro-meio">
        <div className="fc-erro-txt">
          <h1 className="fc-erro-titulo">{titulo}</h1>
          <div className="fc-erro-botoes">{children}</div>
        </div>
        <div className="fc-erro-radar" aria-hidden="true">
          <span className="fc-erro-anel fc-erro-anel-1" />
          <span className="fc-erro-anel fc-erro-anel-2" />
          <span className="fc-erro-anel fc-erro-anel-3" />
          <span className="fc-erro-cruz-v" />
          <span className="fc-erro-cruz-h" />
          <span className="fc-erro-varre" />
          {CARROS.map((c, i) => (
            <span
              key={c.img.src}
              className="fc-erro-blip"
              style={{ left: `${c.x}%`, top: `${c.y}%` }}
            >
              <span className="fc-erro-onda" style={{ animationDelay: `${i * 0.6}s` }} />
              <span className="fc-erro-blip-foto">
                <Image src={c.img} alt="" sizes="88px" />
              </span>
            </span>
          ))}
          <span className={`fc-erro-marca${marca.length > 3 ? " fc-erro-marca-longa" : ""}`}>
            {marca}
          </span>
        </div>
      </div>
    </main>
  );
}

/** A seta do botão principal (a mesma dos botões da marca). */
export function SetaErro(): JSX.Element {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M5 12h14M13 6l6 6-6 6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
