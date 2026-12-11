/**
 * PainelShell
 *
 * Propósito: a moldura do painel da Flashcar (área logada) — menu de ícones à esquerda no
 *   computador; no celular, topo branco com o ícone da marca e barra de baixo.
 * Contexto: usado pelo app/(authed)/layout.tsx. Desenho aprovado no canvas: "Painel · A refinado ·
 *   com o menu do C". As páginas antigas (Equipe, Loja…) entram aqui dentro e ganham as cores da
 *   marca pelo .fc-tema (as variáveis do @radar/ui viram as da Flashcar).
 * Regras importantes: só navegação e apresentação; quem decide o menu de cada papel é o
 *   nav-config (navForRole: o dono de loja que vende chega a 7 itens, aí o menu fica mais justo e
 *   a barra do celular ganha o "Mais"). Páginas que desenham o próprio topo (o Radar) pedem
 *   semCabecalho.
 * A11y: links reais com aria-current; o menu da conta e o sino são botões com aria-expanded.
 */
"use client";

import Image from "next/image";
import Link from "next/link";

import type { NavConfigItem } from "@/lib/nav-config";

import imgIcone from "../assets/icone.png";
import { openSans } from "../fonte";
import "../flashcar.css";
import "./painel.css";

import { BarraCelular } from "./BarraCelular";
import { BotaoAvisos } from "./BotaoAvisos";
import { IconeDuo } from "./IconeDuo";
import { MenuConta, type ContaPainel } from "./MenuConta";

interface PainelShellProps {
  itens: NavConfigItem[];
  ativo?: string;
  conta: ContaPainel;
  titulo: string;
  semCabecalho?: boolean;
  linkLoja?: string;
  /** É da loja: o menu da conta mostra as unidades pra trocar (11/12/2026). */
  comUnidades?: boolean;
  onSair: () => void;
  children: React.ReactNode;
}

export function PainelShell(props: PainelShellProps): JSX.Element {
  const { itens, ativo, conta, titulo, semCabecalho, linkLoja, comUnidades, onSair, children } =
    props;
  return (
    <div className={`fc-tema fc-painel ${openSans.variable}`}>
      <header className="pn-topo-m">
        <Link href="/app" className="pn-marca" aria-label="Flashcar — início do painel">
          <Image src={imgIcone} alt="" width={36} height={36} priority />
        </Link>
        <div className="pn-topo-m-fim">
          <BotaoAvisos />
          <MenuConta conta={conta} onSair={onSair} linkLoja={linkLoja} comUnidades={comUnidades} />
        </div>
      </header>

      <aside className={`pn-trilho${itens.length > 6 ? " pn-trilho-cheio" : ""}`}>
        <Link href="/app" className="pn-marca" aria-label="Flashcar — início do painel">
          <Image src={imgIcone} alt="" width={52} height={52} priority />
        </Link>
        <nav aria-label="Painel" className="pn-nav">
          {itens.map((item) => {
            const on = item.id === ativo;
            return (
              <Link
                key={item.id}
                href={item.href}
                className={`pn-item${on ? " on" : ""}${(item.curto ?? item.label).length > 10 ? " pn-item-longo" : ""}`}
                aria-current={on ? "page" : undefined}
                title={item.curto ? item.label : undefined}
              >
                <IconeDuo nome={item.icone} tamanho={26} tom={on ? "amarelo" : "claro"} />
                {item.curto ?? item.label}
              </Link>
            );
          })}
        </nav>
        <span className="pn-espaco" />
        <MenuConta
          conta={conta}
          onSair={onSair}
          linkLoja={linkLoja}
          comUnidades={comUnidades}
          lado="cima"
        />
      </aside>

      <main className="pn-main">
        {!semCabecalho && (
          <div className="pn-cab">
            <div className="pn-cab-txt">
              <h1 className="pn-h1">{titulo}</h1>
            </div>
            <BotaoAvisos className="pn-so-computador" />
          </div>
        )}
        {children}
      </main>

      <BarraCelular itens={itens} ativo={ativo} />
    </div>
  );
}
