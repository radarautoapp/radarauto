/**
 * Rodape
 *
 * Propósito: Rodapé preto com a frase da marca e o contato.
 * Contexto: seção da landing da Flashcar (features/flashcar/landing), portada do quadro "Landing final" do canvas de design.
 * Regras importantes: só apresentação. Instagram e WhatsApp levam pro /contato até termos os
 *   endereços; o link "Créditos" leva pros créditos das fotos (/creditos).
 * A11y: links e botões reais; imagens decorativas com alt vazio; animações somem com "reduzir movimento".
 */

import Image from "next/image";
import Link from "next/link";

import imgLogo from "../../assets/logo.png";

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
              <Link className="ft-zap fc-roda-ft14" href="/contato">
                <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    d="M20.464 3.488A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"
                    fill="#FFFFFF"
                  />
                  <path
                    d="M12.051 21.785h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884z"
                    fill="#25D366"
                  />
                  <path
                    d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"
                    fill="#FFFFFF"
                  />
                </svg>
                Chamar no WhatsApp
              </Link>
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
                <Link className="fc-roda-ink23" href="/contato">
                  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
                    <defs>
                      <radialGradient
                        id="ig-ft-a"
                        gradientUnits="userSpaceOnUse"
                        cx="6.4"
                        cy="25.9"
                        r="30"
                      >
                        <stop offset="0" stopColor="#FFDD55" />
                        <stop offset="0.1" stopColor="#FFDD55" />
                        <stop offset="0.5" stopColor="#FF543E" />
                        <stop offset="1" stopColor="#C837AB" />
                      </radialGradient>
                      <radialGradient
                        id="ig-ft-b"
                        gradientUnits="userSpaceOnUse"
                        cx="2"
                        cy="-1"
                        r="14"
                      >
                        <stop offset="0" stopColor="#3771C8" />
                        <stop offset="0.13" stopColor="#3771C8" />
                        <stop offset="1" stopColor="#6600FF" stopOpacity="0" />
                      </radialGradient>
                    </defs>
                    <rect
                      x="1.08"
                      y="1.08"
                      width="21.84"
                      height="21.84"
                      rx="5.9"
                      fill="none"
                      stroke="url(#ig-ft-a)"
                      strokeWidth="2.16"
                    />
                    <circle
                      cx="12"
                      cy="12"
                      r="5.08"
                      fill="none"
                      stroke="url(#ig-ft-a)"
                      strokeWidth="2.16"
                    />
                    <circle cx="18.41" cy="5.6" r="1.44" fill="url(#ig-ft-a)" />
                    <rect
                      x="1.08"
                      y="1.08"
                      width="21.84"
                      height="21.84"
                      rx="5.9"
                      fill="none"
                      stroke="url(#ig-ft-b)"
                      strokeWidth="2.16"
                    />
                    <circle
                      cx="12"
                      cy="12"
                      r="5.08"
                      fill="none"
                      stroke="url(#ig-ft-b)"
                      strokeWidth="2.16"
                    />
                    <circle cx="18.41" cy="5.6" r="1.44" fill="url(#ig-ft-b)" />
                  </svg>
                  Instagram
                </Link>
                <Link className="fc-roda-ink23" href="/contato">
                  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M20.464 3.488A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"
                      fill="#FFFFFF"
                    />
                    <path
                      d="M12.051 21.785h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884z"
                      fill="#25D366"
                    />
                    <path
                      d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"
                      fill="#FFFFFF"
                    />
                  </svg>
                  WhatsApp
                </Link>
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
