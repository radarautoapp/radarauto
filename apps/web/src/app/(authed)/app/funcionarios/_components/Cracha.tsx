/**
 * Cracha
 *
 * Propósito: uma pessoa da equipe no crachá da loja ("Equipe · A · Crachás", quadro 08/12): faixa no
 *   alto com o furo do cordão e o nome da loja, as iniciais grandes, nome, e-mail, o selo da situação e
 *   o rodapé com a data e as ações.
 * Contexto: grade de /app/funcionarios. Faixa preta = você (dono), vermelha = funcionário ativo,
 *   cinza = convite ainda não aceito.
 * Regras importantes: só mostra o que vem do backend (GET /employees); as ações chegam prontas da página.
 * A11y: cada crachá é um <article> com o nome; ícones decorativos; os botões têm rótulo próprio.
 */
"use client";

import Image from "next/image";

import imgIcone from "@/features/flashcar/assets/icone.png";

export type TipoCracha = "dono" | "ativo" | "convite";

export interface CrachaProps {
  tipo: TipoCracha;
  loja: string | null;
  nome: string;
  email: string;
  iniciais: string;
  selo: React.ReactNode;
  rodape: React.ReactNode;
  acoes?: React.ReactNode;
}

export function Cracha({
  tipo,
  loja,
  nome,
  email,
  iniciais,
  selo,
  rodape,
  acoes,
}: CrachaProps): JSX.Element {
  return (
    <article className={`eq-cracha eq-${tipo}`} aria-label={nome}>
      <div className="eq-faixa">
        <span className="eq-furo" aria-hidden="true" />
        <span className="eq-loja">
          <Image src={imgIcone} alt="" width={16} height={16} className="eq-loja-icone" />
          {loja ?? "Flashcar"}
        </span>
      </div>
      <span className="eq-ini" aria-hidden="true">
        {iniciais}
      </span>
      <span className="eq-nome">{nome}</span>
      <span className="eq-email">{email}</span>
      <span className="eq-selo">{selo}</span>
      <div className="eq-rodape">
        <span className="eq-rodape-txt">{rodape}</span>
        {acoes && <span className="eq-acoes">{acoes}</span>}
      </div>
    </article>
  );
}
