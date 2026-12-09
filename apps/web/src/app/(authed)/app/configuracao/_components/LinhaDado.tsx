/**
 * LinhaDado
 *
 * Propósito: uma linha de dado na tela Loja ("A · Vitrine ao vivo"): ícone, rótulo, valor e a ação —
 *   editar (lápis), adicionar (quando ainda não tem) ou o cadeado (quando o dado não muda).
 * Contexto: blocos Sua loja, Dados da Receita e Você de /app/configuracao.
 * Regras importantes: sem onEditar a linha é só leitura (cadeado). Quem decide o que é editável é a
 *   página, do mesmo jeito que antes (o backend é quem valida).
 * A11y: o botão diz o que edita; o cadeado tem rótulo pro leitor de tela.
 */
"use client";

import { IconeDuo, type NomeIcone } from "@/features/flashcar/painel/IconeDuo";

export interface LinhaDadoProps {
  icone: NomeIcone;
  rotulo: string;
  /** null = ainda não tem. */
  valor: string | null;
  /** Sem isso, a linha é só leitura. */
  onEditar?: () => void;
  /** Texto do botão quando ainda não tem (padrão "Adicionar"). */
  rotuloAdicionar?: string;
  /** Por que não muda (padrão "Não muda"). */
  porQueTravado?: string;
}

export function LinhaDado({
  icone,
  rotulo,
  valor,
  onEditar,
  rotuloAdicionar = "Adicionar",
  porQueTravado = "Não muda",
}: LinhaDadoProps): JSX.Element {
  return (
    <div className="lj-linha">
      <span className="lj-linha-icone" aria-hidden="true">
        <IconeDuo nome={icone} tamanho={22} />
      </span>
      <span className="lj-linha-txt">
        <span className="lj-rotulo">{rotulo}</span>
        {valor ? (
          <span className="lj-valor">{valor}</span>
        ) : (
          <span className="lj-vazio">Ainda não tem</span>
        )}
      </span>
      {onEditar && !valor ? (
        <button type="button" className="lj-adicionar" onClick={onEditar}>
          <IconeDuo nome="plus" tamanho={16} tom="amarelo" />
          {rotuloAdicionar}
        </button>
      ) : onEditar ? (
        <button
          type="button"
          className="lj-redondo"
          aria-label={`Editar ${rotulo.toLowerCase()}`}
          title="Editar"
          onClick={onEditar}
        >
          <IconeDuo nome="edit" tamanho={20} />
        </button>
      ) : (
        <span className="lj-trava" role="img" aria-label={porQueTravado} title={porQueTravado}>
          <IconeDuo nome="cadeado" tamanho={20} tom="cinza" />
        </span>
      )}
    </div>
  );
}
