/**
 * CarroNaVitrine
 *
 * Propósito: o carro do link compartilhado na vitrine vermelha do login — o selo "Te mandaram esse
 *   carro" e o card do Radar (foto, "-X% FIPE", nome, ano · km · cidade, preço e FIPE riscada) em
 *   cima do sol amarelo.
 * Contexto: usado pelo AuthFlashcar quando recebe `carro` (página /v/[id], desenho aprovado
 *   "Link do carro · C · Login com o carro").
 * Regras importantes: só mostra os dados públicos da prévia (os mesmos do cartão do WhatsApp);
 *   nada de loja nem contato. A faixa da FIPE é a mesma do Radar (lib/faixas-fipe).
 * A11y: o card tem rótulo com o nome do carro; sol e órbita são enfeite (aria-hidden).
 */
import { diffFipe } from "@/lib/faixas-fipe";

export type CarroDoLink = {
  /** "Marca Modelo", como no card do Radar. */
  nome: string;
  ano: number;
  km: number;
  /** "Cidade - UF". */
  cidade: string;
  precoCents: number;
  fipeCents: number;
  foto: string | null;
};

const brl = (cents: number): string =>
  (cents / 100).toLocaleString("pt-BR", { maximumFractionDigits: 0 });

export function CarroNaVitrine({ carro }: { carro: CarroDoLink }): JSX.Element {
  const diff = carro.fipeCents > 0 ? diffFipe(carro.precoCents, carro.fipeCents) : 0;
  return (
    <div className="fc-carro">
      <span className="fc-carro-sol" aria-hidden="true" />
      <span className="fc-carro-orbita" aria-hidden="true" />
      <span className="fc-carro-chip">
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M13.5 2L4.5 13.5h6L9.5 22l9-11.5h-6z" fill="#FCE61E" />
        </svg>
        Te mandaram esse carro
      </span>
      <article className="fc-carro-card" aria-label={`${carro.nome} ${carro.ano}`}>
        {carro.foto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="fc-carro-foto" src={carro.foto} alt="" />
        ) : (
          <span className="fc-carro-foto fc-carro-sem-foto" />
        )}
        {diff < 0 && <span className="fc-carro-etiqueta">{diff}% FIPE</span>}
        <div className="fc-carro-ficha">
          <p className="fc-carro-nome">{carro.nome}</p>
          <span className="fc-carro-linha">
            {carro.ano} · {carro.km.toLocaleString("pt-BR")} km · {carro.cidade}
          </span>
          <div className="fc-carro-preco">
            <strong>R$ {brl(carro.precoCents)}</strong>
            {carro.fipeCents > 0 && <s>FIPE R$ {brl(carro.fipeCents)}</s>}
          </div>
        </div>
      </article>
    </div>
  );
}
