/**
 * NotFound — endereço que não existe (404)
 *
 * Propósito: a página que aparece quando o endereço não existe no site (no lugar da página do Next,
 *   em inglês). Desenho aprovado: "Página de erro · A · Fora do radar".
 * Contexto: o Next usa este arquivo pra qualquer endereço sem rota, dentro só do layout raiz.
 * Regras importantes: "Abrir o Radar" leva pra /app/catalogo; quem não entrou cai no login.
 */
import type { Metadata } from "next";
import Link from "next/link";

import { PaginaErro, SetaErro } from "@/features/flashcar/components/PaginaErro";

export const metadata: Metadata = {
  title: "Página não encontrada — Flashcar",
};

export default function NotFound(): JSX.Element {
  return (
    <PaginaErro marca="404" titulo="Essa página saiu do radar">
      <Link href="/" className="fc-erro-botao">
        Voltar pro início
        <SetaErro />
      </Link>
      <Link href="/app/catalogo" className="fc-erro-botao fc-erro-botao-linha">
        Abrir o Radar
      </Link>
    </PaginaErro>
  );
}
