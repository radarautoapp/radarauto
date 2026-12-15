/**
 * JanelaConfirmar
 *
 * Propósito: a pergunta de sim/não do painel no design novo (11/12/2026: as confirmações ainda eram as
 *   do design antigo). No computador é a janela no meio da tela; no celular, a folha que sobe de baixo
 *   (o mesmo FolhaOuBalao do "⋯" do carro e da janela de publicar).
 * Contexto: sair da conta, excluir carro, tirar da equipe, aparelhos conectados, remover a logo, excluir loja.
 * Regras importantes: o foco começa no "Cancelar" (o primeiro botão), pra ninguém confirmar uma ação
 *   que não volta sem querer; no celular o botão de confirmar fica em cima (ordem invertida no CSS).
 *   Enquanto `carregando`, os dois botões ficam travados e fechar não faz nada.
 *   Com `digitar` (15/12/2026, excluir loja), o botão só libera depois de escrever a palavra: é pra ação
 *   grande demais pra um toque sem querer. Aí o foco começa no campo.
 * A11y: role="dialog" com o título como nome (FolhaOuBalao); o erro é role="alert".
 */
"use client";

import { useEffect, useId, useState, type ReactNode } from "react";

import { FormField, Input } from "./campos";
import { FolhaOuBalao } from "./FolhaOuBalao";

export interface JanelaConfirmarProps {
  aberta: boolean;
  titulo: string;
  texto?: ReactNode;
  rotuloConfirmar: string;
  rotuloCancelar?: string;
  /** Ação que apaga ou tira algo: o botão de confirmar fica vermelho (o padrão). */
  perigo?: boolean;
  carregando?: boolean;
  erro?: string | null;
  /** Palavra em maiúsculas que a pessoa escreve pra liberar o botão (ex.: "EXCLUIR"). */
  digitar?: string;
  onConfirmar: () => void;
  onCancelar: () => void;
}

export function JanelaConfirmar({
  aberta,
  titulo,
  texto,
  rotuloConfirmar,
  rotuloCancelar = "Cancelar",
  perigo = true,
  carregando = false,
  erro,
  digitar,
  onConfirmar,
  onCancelar,
}: JanelaConfirmarProps): JSX.Element | null {
  const campo = useId();
  const [digitado, setDigitado] = useState("");
  useEffect(() => {
    if (!aberta) setDigitado("");
  }, [aberta]);
  const travado = carregando || (!!digitar && digitado.trim().toUpperCase() !== digitar);
  const fechar = (): void => {
    if (!carregando) onCancelar();
  };
  return (
    <FolhaOuBalao
      aberto={aberta}
      onFechar={fechar}
      titulo={titulo}
      classeBalao=""
      papel="dialog"
      noComputador="janela"
    >
      <div className="pn-confirmar">
        {texto && <p className="pn-confirmar-texto">{texto}</p>}
        {digitar && (
          <FormField label={`Digite ${digitar} pra confirmar`} htmlFor={campo}>
            <Input
              id={campo}
              value={digitado}
              onChange={(e) => setDigitado(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !travado) onConfirmar();
              }}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              disabled={carregando}
            />
          </FormField>
        )}
        {erro && (
          <p className="pn-confirmar-erro" role="alert">
            {erro}
          </p>
        )}
        <div className="pn-confirmar-acoes">
          <button type="button" className="pn-botao-claro" onClick={fechar} disabled={carregando}>
            {rotuloCancelar}
          </button>
          <button
            type="button"
            className={perigo ? "pn-botao-forte" : "pn-botao-forte pn-botao-tinta"}
            onClick={onConfirmar}
            disabled={travado}
            aria-busy={carregando || undefined}
          >
            {carregando ? "Aguarde…" : rotuloConfirmar}
          </button>
        </div>
      </div>
    </FolhaOuBalao>
  );
}
