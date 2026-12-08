/**
 * FlashcarLanding
 *
 * Propósito: página inicial da Flashcar (visitante não logado) — topo, números, por que, como
 *   funciona, painel, depoimento, chamada final e rodapé.
 * Contexto: renderizada por app/page.tsx; portada do quadro "Landing final" do canvas de design
 *   (as seções em ./secoes saíram de lá, com os mesmos textos e medidas).
 * Regras importantes: só apresentação, sem regra de negócio; números, carros e depoimento são de
 *   exemplo até termos os reais.
 * Performance: entradas animadas por um IntersectionObserver só (useRevelar); animações em CSS.
 * A11y: tudo continua legível sem animação ("reduzir movimento" desliga as entradas).
 */
"use client";

import { useRef } from "react";

import { openSans } from "../fonte";
import "../flashcar.css";

import { Chamada } from "./secoes/Chamada";
import { ComoFunciona } from "./secoes/ComoFunciona";
import { Depoimento } from "./secoes/Depoimento";
import { Numeros } from "./secoes/Numeros";
import { Painel } from "./secoes/Painel";
import { PorQue } from "./secoes/PorQue";
import { Rodape } from "./secoes/Rodape";
import { Topo } from "./secoes/Topo";
import { useRevelar } from "./useRevelar";

export function FlashcarLanding(): JSX.Element {
  const raiz = useRef<HTMLDivElement>(null);
  useRevelar(raiz);
  return (
    <div ref={raiz} id="topo" className={`fc-landing lv-root ${openSans.variable}`}>
      <Topo />
      <Numeros />
      <PorQue />
      <ComoFunciona />
      <Painel />
      <Depoimento />
      <Chamada />
      <Rodape />
    </div>
  );
}
