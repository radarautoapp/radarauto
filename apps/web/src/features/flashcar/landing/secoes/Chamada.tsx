/**
 * Chamada
 *
 * Propósito: "Bora garimpar?" no amarelo com o relâmpago na marca d'água.
 * Contexto: seção da landing da Flashcar (features/flashcar/landing), portada do quadro "Landing final" do canvas de design.
 * Regras importantes: só apresentação; textos e números de exemplo vêm do desenho aprovado (trocar pelos reais quando houver).
 * A11y: links e botões reais; imagens decorativas com alt vazio; animações somem com "reduzir movimento".
 */

import Image from "next/image";
import Link from "next/link";

import imgIcone from "../../assets/icone.png";

export function Chamada(): JSX.Element {
  return (
    <div className="an" data-an="cta">
      <section className="fc-cta-sectio1">
        <Image className="cta-marca fc-cta-cta2" src={imgIcone} alt="" aria-hidden="true" />
        <div className="lv-wrap lv-sec lv-cta fc-cta-lv3">
          <h2 className="fc-cta-h24">
            <span className="cta-l rv fc-cta-cta5">Bora</span>
            <br />
            <span className="cta-l rv fc-cta-cta6">garimpar?</span>
          </h2>
          <Link className="lv-brilho cta-btn rv fc-cta-lv7" href="/cadastro">
            Cadastre sua loja
            <span className="lv-brilho-f" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
