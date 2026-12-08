/**
 * Painel
 *
 * Propósito: "O painel da sua loja": Radar, Favoritos e Compras.
 * Contexto: seção da landing da Flashcar (features/flashcar/landing), portada do quadro "Landing final" do canvas de design.
 * Regras importantes: só apresentação; textos e números de exemplo vêm do desenho aprovado (trocar pelos reais quando houver).
 * A11y: links e botões reais; imagens decorativas com alt vazio; animações somem com "reduzir movimento".
 */

import Link from "next/link";

import { TelaRadar } from "./painel/TelaRadar";
import { TelaFavoritos } from "./painel/TelaFavoritos";
import { TelaCompras } from "./painel/TelaCompras";

export function Painel(): JSX.Element {
  return (
    <section className="fc-pain-sectio1" id="painel">
      <div className="lv-wrap lv-sec fc-pain-lv2">
        <div className="an" data-an="pncab">
          <div className="rv rv-up">
            <div className="fc-pain-div3">
              <div className="fc-pain-div4">
                <h2 className="fc-pain-h25">Radar, favoritos e compras num painel só.</h2>
              </div>
              <Link className="fc-pain-ink6" href="/cadastro">
                Ver o painel
              </Link>
            </div>
          </div>
        </div>
        <div className="lv-grid fc-pain-lv7">
          <TelaRadar />
          <TelaFavoritos />
          <TelaCompras />
        </div>
      </div>
    </section>
  );
}
