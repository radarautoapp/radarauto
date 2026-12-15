/**
 * Página Contato
 * Propósito: os canais da Flashcar: WhatsApp (em destaque), Instagram e e-mail.
 * Contexto: rota /contato, route group (content). Os dados vêm de lib/contato-flashcar.
 * Regras importantes: cada canal abre direto no aplicativo dele. Sem formulário (exigiria endpoint na
 *   API) e sem subtítulo. Estilos em app/content.css (prefixo ct-).
 * A11y: links reais com o nome do canal no texto; o símbolo da marca é enfeite.
 */
import type { Metadata } from "next";
import Image from "next/image";

import imgIcone from "@/features/flashcar/assets/icone.png";
import { IconeInstagram, IconeWhatsAppCor } from "@/features/flashcar/components/IconesRedes";
import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";
import { CONTATO_FLASHCAR } from "@/lib/contato-flashcar";
import { linkDaConversa, telefoneParaLer } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Contato — Flashcar",
  description: "Fale com a Flashcar pelo WhatsApp, pelo Instagram ou por e-mail.",
};

export default function ContatoPage(): JSX.Element {
  const { email, whatsapp, instagram } = CONTATO_FLASHCAR;
  const [antes, depois] = email.split("@");

  return (
    <>
      <h1>Fale com a Flashcar</h1>

      <div className="ct-canais">
        <section className="ct-zap" aria-labelledby="ct-zap-nome">
          <span className="ct-sol" aria-hidden="true">
            <Image src={imgIcone} alt="" sizes="60px" />
          </span>
          <h2 id="ct-zap-nome" className="ct-zap-nome">
            WhatsApp
          </h2>
          <p className="ct-zap-numero">{telefoneParaLer(whatsapp)}</p>
          <a
            className="ct-zap-botao"
            href={linkDaConversa(whatsapp)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <IconeWhatsAppCor />
            Chamar no WhatsApp
          </a>
        </section>

        <a className="ct-canal" href={instagram.url} target="_blank" rel="noopener noreferrer">
          <span className="ct-icone">
            <IconeInstagram tamanho={26} />
          </span>
          <span className="ct-txt">
            <span className="ct-nome">Instagram</span>
            <span className="ct-valor">{instagram.perfil}</span>
          </span>
          <IconeDuo nome="setaDireita" tom="tinta" tamanho={20} className="ct-seta" />
        </a>

        <a className="ct-canal" href={`mailto:${email}`}>
          <span className="ct-icone">
            <IconeDuo nome="mail" tamanho={26} />
          </span>
          <span className="ct-txt">
            <span className="ct-nome">E-mail</span>
            <span className="ct-valor">
              {antes}@<wbr />
              {depois}
            </span>
          </span>
          <IconeDuo nome="setaDireita" tom="tinta" tamanho={20} className="ct-seta" />
        </a>
      </div>
    </>
  );
}
