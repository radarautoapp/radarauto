/**
 * Root Page (/)
 *
 * Visitante não-logado → vê a landing da Flashcar (features/flashcar/landing).
 * Logado → vai pro /app (LevaProPainel).
 *
 * A landing vem pronta do servidor (15/12/2026): antes a página chegava vazia e só aparecia depois do JavaScript,
 * então o Google e os robôs de prévia não liam nada e no celular demorava mais pra abrir.
 */
import { FlashcarLanding } from "@/features/flashcar/landing/FlashcarLanding";
import { comBase } from "@/lib/base";

import { LevaProPainel } from "./LevaProPainel";

/** Roda antes de a página aparecer: quem já entrou não vê a landing piscar. */
const SCRIPT_DE_ENTRADA = `try{if(localStorage.getItem("radar:token")){document.documentElement.style.visibility="hidden";location.replace(${JSON.stringify(comBase("/app"))})}}catch(e){}`;

export default function RootPage(): JSX.Element {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SCRIPT_DE_ENTRADA }} />
      <LevaProPainel>
        <FlashcarLanding />
      </LevaProPainel>
    </>
  );
}
