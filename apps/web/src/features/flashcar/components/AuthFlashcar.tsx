/**
 * AuthFlashcar
 *
 * Propósito: moldura "Vitrine" do login e do cadastro da Flashcar — painel vermelho com a logo,
 *   o aviso "Novo no radar", a cena da Hilux e a frase da marca; o formulário vai à direita
 *   (no celular, o painel vira o topo e o formulário sobe por baixo dele).
 * Contexto: usado em app/(public)/login, app/(public)/cadastro, no convite e no link compartilhado
 *   do carro (/v/[id]). Desenho aprovado: "Login · 1 · Vitrine vermelha" e "Cadastro · 1ª tela · 1 ·
 *   Vitrine" no canvas; com `carro`, a vitrine mostra o carro do link no lugar do aviso e da Hilux
 *   ("Link do carro · C · Login com o carro").
 * Regras importantes: só apresentação. O aviso "Novo no radar" é ilustrativo (aria-hidden).
 *   Dentro desta moldura as variáveis do design system (--primary, --font…) passam a ser as da
 *   marca, então os campos do @radar/ui já aparecem no visual da Flashcar.
 * A11y: a logo leva para a página inicial; enfeites são decorativos.
 */
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import imgKicks from "../assets/kicks.jpg";
import imgLogo from "../assets/logo.png";
import { openSans } from "../fonte";
import "../flashcar.css";

import { CarroNaVitrine, type CarroDoLink } from "./CarroNaVitrine";
import { CenaHilux } from "./CenaHilux";

export type AuthFlashcarProps = {
  children: ReactNode;
  /** No celular, esconde a cena e deixa só a logo no topo (etapas 2+ do cadastro). */
  compacto?: boolean;
  /** O carro do link compartilhado: aparece na vitrine no lugar do aviso e da Hilux. */
  carro?: CarroDoLink;
};

export function AuthFlashcar({
  children,
  compacto = false,
  carro,
}: AuthFlashcarProps): JSX.Element {
  const classes = [
    "fc-landing",
    "fc-auth",
    "lv-root",
    "lg1",
    compacto ? "fc-auth-compacto" : "",
    carro ? "fc-auth-com-carro" : "",
    openSans.variable,
  ];
  return (
    <div className={classes.filter(Boolean).join(" ")}>
      <section className="fc-auth-vitrine">
        <Link href="/" className="fc-auth-logo-link" aria-label="Flashcar — página inicial">
          <Image className="fc-auth-logo" src={imgLogo} alt="Flashcar" priority />
        </Link>
        {carro ? (
          <CarroNaVitrine carro={carro} />
        ) : (
          <>
            <div className="fc-auth-aviso" aria-hidden="true">
              <span className="fc-auth-aviso-foto">
                <Image src={imgKicks} alt="" fill sizes="56px" />
              </span>
              <span className="fc-auth-aviso-txt">
                <span className="fc-auth-aviso-tag">Novo no radar</span>
                <span className="fc-auth-aviso-carro">Kicks SV 2022</span>
                <span className="fc-auth-aviso-cidade">Joinville, SC</span>
              </span>
              <span className="fc-selo">-10%</span>
            </div>
            <div className="an on fc-auth-cena">
              <CenaHilux />
            </div>
          </>
        )}
        <p className="fc-auth-frase">
          Garimpe.
          <br />
          Compre <span>abaixo da FIPE.</span>
        </p>
      </section>
      <section className="fc-auth-lado">{children}</section>
    </div>
  );
}
