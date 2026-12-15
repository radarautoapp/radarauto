/**
 * Rodape
 *
 * Propósito: Rodapé preto com a frase da marca e o contato.
 * Contexto: seção da landing da Flashcar (features/flashcar/landing), portada do quadro "Landing final" do canvas de design.
 * Regras importantes: só apresentação. Instagram e WhatsApp abrem os canais da Flashcar
 *   (lib/contato-flashcar, 15/12/2026); "Créditos" leva pros créditos das fotos (/creditos).
 * A11y: links e botões reais; imagens decorativas com alt vazio; animações somem com "reduzir movimento".
 */

import Image from "next/image";
import Link from "next/link";

import { CONTATO_FLASHCAR } from "@/lib/contato-flashcar";
import { linkDaConversa } from "@/lib/whatsapp";

import imgLogo from "../../assets/logo.png";
import { IconeInstagram, IconeWhatsAppCor } from "../../components/IconesRedes";

export function Rodape(): JSX.Element {
  return (
    <div className="an" data-an="rodape">
      <footer className="lv-foot fc-roda-lv1">
        <div className="lv-wrap lv-foot-in fc-roda-lv2">
          <div className="lv-grid fc-roda-lv3">
            <div className="fc-roda-div4">
              <Image className="fc-roda-img5" src={imgLogo} alt="Flashcar" />
              <span className="fc-roda-span6">
                <span className="ftl rv rv-up fc-roda-ftl7">Garimpe.</span>
                <br />
                <span className="ftl rv rv-up fc-roda-ftl8">
                  Compre <span className="fc-roda-span9">abaixo</span>
                </span>
                <br />
                <span className="ftl rv rv-up fc-roda-ftl10">da FIPE.</span>
              </span>
            </div>
            <div className="rv rv-up fc-roda-rv11">
              <span className="fc-roda-span12">Fale com a gente</span>
              <span className="fc-roda-span13">Dúvidas antes de cadastrar sua loja?</span>
              <a
                className="ft-zap fc-roda-ft14"
                href={linkDaConversa(CONTATO_FLASHCAR.whatsapp)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <IconeWhatsAppCor />
                Chamar no WhatsApp
              </a>
            </div>
          </div>
          <div className="fc-roda-div15">
            <div className="lv-fnav fc-roda-lv16">
              <nav className="fc-roda-nav17" aria-label="Produto">
                <span className="fc-roda-span18">Produto</span>
                <a className="fc-roda-a19" href="#como-funciona">
                  Como funciona
                </a>
                <a className="fc-roda-a19" href="#painel">
                  Garimpar
                </a>
              </nav>
              <nav className="fc-roda-nav17" aria-label="Flashcar">
                <span className="fc-roda-span18">Flashcar</span>
                <Link className="fc-roda-a19" href="/sobre">
                  Sobre
                </Link>
                <Link className="fc-roda-a19" href="/contato">
                  Contato
                </Link>
                <Link className="fc-roda-a19" href="/privacidade">
                  Privacidade
                </Link>
                <Link className="fc-roda-a19" href="/termos">
                  Termos
                </Link>
                <Link className="fc-roda-a19" href="/creditos">
                  Créditos
                </Link>
              </nav>
              <nav className="fc-roda-nav17" aria-label="Conta">
                <span className="fc-roda-span18">Conta</span>
                <Link className="fc-roda-a19" href="/cadastro">
                  Criar conta
                </Link>
                <Link className="fc-roda-a19" href="/login">
                  Entrar
                </Link>
              </nav>
            </div>
            <div className="fc-roda-div20">
              <span className="fc-roda-span21">Siga a Flashcar</span>
              <div className="fc-roda-div22">
                <a
                  className="fc-roda-ink23"
                  href={CONTATO_FLASHCAR.instagram.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <IconeInstagram />
                  Instagram
                </a>
                <a
                  className="fc-roda-ink23"
                  href={linkDaConversa(CONTATO_FLASHCAR.whatsapp)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <IconeWhatsAppCor />
                  WhatsApp
                </a>
              </div>
            </div>
          </div>
          <div className="fc-roda-div24">
            <p className="fc-roda-p25">
              A Flashcar destaca oportunidades abaixo da tabela FIPE, mas não garante quantidade
              mínima de carros nessa condição nem percentual mínimo de desconto. Preços e condições
              podem mudar sem aviso.
            </p>
          </div>
          <div className="fc-roda-div26">
            <span>© 2026 Flashcar · Feito no Brasil</span>
            <a className="fc-roda-a27" href="#topo">
              Voltar ao topo
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M12 19V5M5 12l7-7 7 7"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
