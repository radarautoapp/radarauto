/**
 * EmBreve
 *
 * Propósito: tela de "isso abre em breve" para as partes do painel que já estão no menu do
 *   desenho aprovado mas ainda não existem no sistema (Favoritos e Compras).
 * Contexto: app/(authed)/app/favoritos (Compras saiu do menu em 09/12/2026).
 * Regras importantes: não promete data nem inventa número; só diz o que vai ter e leva de volta
 *   pro Radar.
 * A11y: título real (h2) e link real.
 */
import Link from "next/link";

import { IconeDuo, type NomeIcone } from "./IconeDuo";

interface EmBreveProps {
  icone: NomeIcone;
  titulo: string;
  texto: string;
}

export function EmBreve({ icone, titulo, texto }: EmBreveProps): JSX.Element {
  return (
    <section className="pn-embreve">
      <span className="pn-embreve-ic">
        <IconeDuo nome={icone} tamanho={44} />
      </span>
      <span className="pn-embreve-selo">Em breve</span>
      <h2 className="pn-h2">{titulo}</h2>
      <p>{texto}</p>
      <Link href="/app/catalogo" className="pn-botao">
        Ir para o Radar
      </Link>
    </section>
  );
}
