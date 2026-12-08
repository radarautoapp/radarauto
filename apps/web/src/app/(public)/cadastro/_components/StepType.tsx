/**
 * StepType — escolha entre Lojista e Revendedor (1ª etapa do cadastro).
 *
 * Visual da Flashcar ("Cadastro · 1ª tela · Vitrine" do canvas): dois cartões grandes com ícone
 * no estilo Corte, nome em itálico e um "radio" amarelo quando escolhido. Modelo novo: os dois
 * tipos só COMPRAM — o lojista pela loja (CNPJ), o revendedor no próprio CPF.
 * A11y: botões reais com aria-pressed; o grupo tem rótulo.
 */
import type { AccountType } from "./types";

export interface StepTypeProps {
  selected: AccountType | null;
  onSelect: (t: AccountType) => void;
}

function IconeLoja(): JSX.Element {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4.5 11h15v8a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 19z" fill="#DC3B3B" />
      <path
        d="M3.2 8.6L5 4.4A1.5 1.5 0 0 1 6.4 3.5h11.2a1.5 1.5 0 0 1 1.4.9l1.8 4.2a2.6 2.6 0 0 1-4.6 2.2a2.6 2.6 0 0 1-4.2 0a2.6 2.6 0 0 1-4.2 0a2.6 2.6 0 0 1-4.6-2.2z"
        fill="#FCE61E"
      />
      <path d="M10 14.5h4v6h-4z" fill="#FCE61E" />
    </svg>
  );
}

function IconePessoa(): JSX.Element {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8.2 7.6a3.8 3.8 0 1 0 7.6 0a3.8 3.8 0 1 0 -7.6 0z" fill="#FCE61E" />
      <path
        d="M4.4 19.4c.8-3.9 3.7-6.1 7.6-6.1s6.8 2.2 7.6 6.1c.2 1-.6 1.9-1.6 1.9H6c-1 0-1.8-.9-1.6-1.9z"
        fill="#DC3B3B"
      />
    </svg>
  );
}

const CHECK = (
  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M5 12.5l4.5 4.5L19 7.5"
      fill="none"
      stroke="#121212"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const OPCOES: { tipo: AccountType; nome: string; linha: string; Icone: () => JSX.Element }[] = [
  { tipo: "lojista", nome: "Lojista", linha: "Compro pra minha loja · CNPJ", Icone: IconeLoja },
  {
    tipo: "revendedor",
    nome: "Revendedor",
    linha: "Compro e revendo no meu CPF",
    Icone: IconePessoa,
  },
];

export function StepType({ selected, onSelect }: StepTypeProps): JSX.Element {
  return (
    <>
      <h1 className="wiz-title">Quem é você?</h1>
      <div className="fc-ops" role="group" aria-label="Tipo de conta">
        {OPCOES.map(({ tipo, nome, linha, Icone }) => (
          <button
            key={tipo}
            type="button"
            className={`fc-op${selected === tipo ? " on" : ""}`}
            aria-pressed={selected === tipo}
            onClick={() => onSelect(tipo)}
          >
            <span className="fc-op-ic">
              <Icone />
            </span>
            <span className="fc-op-txt">
              <span className="fc-op-nome">{nome}</span>
              <span className="fc-op-linha">{linha}</span>
            </span>
            <span className="fc-radio">{CHECK}</span>
          </button>
        ))}
      </div>
    </>
  );
}
