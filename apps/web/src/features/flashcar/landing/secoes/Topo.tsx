/**
 * Topo
 *
 * Propósito: Topo vermelho com a foto, o título em relâmpago e a faixa amarela correndo.
 * Contexto: seção da landing da Flashcar (features/flashcar/landing), portada do quadro "Landing final" do canvas de design.
 * Regras importantes: só apresentação; textos e números de exemplo vêm do desenho aprovado (trocar pelos reais quando houver).
 * A11y: links e botões reais; imagens decorativas com alt vazio; animações somem com "reduzir movimento".
 */

import Image from "next/image";
import Link from "next/link";

import imgLogo from "../../assets/logo.png";
import imgTopo from "../../assets/topo.webp";
import imgTopoCelular from "../../assets/topo-celular.webp";

import { Faixa } from "./Faixa";

export function Topo(): JSX.Element {
  return (
    // já nasce "on": a entrada toca na primeira pintura, sem esperar o JavaScript (a página vem pronta do servidor)
    <div className="an on" data-an="hero">
      <section className="fc-hero-sectio1">
        <Image
          className="lv-hide lv-foto fc-hero-lv2"
          src={imgTopo}
          alt=""
          priority
          sizes="(max-width: 900px) 1px, 1800px"
        />
        <div className="lv-hide fc-hero-lv3" aria-hidden="true" />
        <div className="fc-hero-div4">
          <header className="lv-wrap rv rv-down fc-hero-lv5">
            <Image className="fc-hero-img6" src={imgLogo} alt="Flashcar" priority />
            <nav className="lv-nav fc-hero-lv7" aria-label="Principal">
              <a className="fc-hero-a8" href="#como-funciona">
                Como funciona
              </a>
              <a className="fc-hero-a8" href="#painel">
                Garimpar
              </a>
            </nav>
            <div className="fc-hero-div9" />
            <div className="fc-hero-div10">
              {/* o Entrar aparece também no celular (11/12/2026, pedido dele: "na landing no mobile não tem o
                  botão entrar, precisa ter") */}
              <Link className="fc-hero-ink11" href="/login">
                Entrar
              </Link>
              <Link className="fc-hero-ink12" href="/cadastro">
                Cadastrar
              </Link>
            </div>
          </header>
          <div className="lv-wrap lv-hero-m fc-hero-lv13">
            <div className="lv-only-mb fc-hero-lv14" aria-hidden="true">
              <Image
                className="lv-foto fc-hero-lv15"
                src={imgTopoCelular}
                alt=""
                priority
                sizes="(max-width: 900px) 100vw, 1px"
              />
              <div className="fc-hero-div16" />
            </div>
            <div className="lv-hero-t fc-hero-lv17">
              <h1 className="fc-hero-h118">
                <span className="h1l rv fc-hero-h1l19">Garimpe.</span>
                <br />
                <span className="h1l rv fc-hero-h1l20">Compre</span>
                <br />
                <span className="h1l lv-ouro rv fc-hero-h1l21">
                  abaixo <span className="lv-quebra" />
                  da FIPE.
                </span>
              </h1>
              <div className="lv-btns rv rv-up fc-hero-lv22">
                <Link className="lv-brilho fc-hero-lv23" href="/cadastro">
                  Criar conta
                  <span className="lv-brilho-f" aria-hidden="true" />
                </Link>
                <a className="fc-hero-a24" href="#painel">
                  Ver o radar
                </a>
              </div>
            </div>
            <div className="lv-hide lv-hero-v fc-hero-lv25" aria-hidden="true" />
          </div>
          <span className="lv-flash fc-hero-lv26" aria-hidden="true" />
          <Faixa />
        </div>
      </section>
    </div>
  );
}
