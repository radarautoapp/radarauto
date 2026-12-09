"use client";

/**
 * Erro — quando uma tela quebra ao montar
 *
 * Propósito: no lugar da página de erro do Next (em inglês), a página de erro da Flashcar com
 *   "Algo deu errado" e o botão "Tentar de novo" (monta a tela outra vez). Mesmo desenho do 404
 *   ("Página de erro · A · Fora do radar"), com "Ops!" no meio do radar.
 * Contexto: limite de erro do App Router pra tudo abaixo do layout raiz (site, login, painel).
 *   Erro no próprio layout raiz não passa por aqui.
 * Regras importantes: não mostra a mensagem técnica do erro pra pessoa.
 */
import Link from "next/link";

import { PaginaErro, SetaErro } from "@/features/flashcar/components/PaginaErro";

export default function Erro({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}): JSX.Element {
  return (
    <PaginaErro marca="Ops!" titulo="Algo deu errado">
      <button type="button" className="fc-erro-botao" onClick={reset}>
        Tentar de novo
        <SetaErro />
      </button>
      <Link href="/" className="fc-erro-botao fc-erro-botao-linha">
        Voltar pro início
      </Link>
    </PaginaErro>
  );
}
