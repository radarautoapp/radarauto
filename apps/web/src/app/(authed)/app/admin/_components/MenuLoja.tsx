/**
 * MenuLoja
 *
 * Propósito: o "⋯" de cada loja em Unidades (admin): trocar o e-mail de entrada do dono e excluir a loja.
 * Contexto: app/(authed)/app/admin/lojistas/page.tsx, no fim da linha, depois da chave Ativo/Inativo.
 *   Pedidos de 15/12/2026. O menu e as janelas são os do "⋯" do carro (FolhaOuBalao, JanelaConfirmar).
 * Regras importantes: excluir pede pra escrever EXCLUIR e mostra o que sai junto (carros e pessoas). As lojas
 *   da rede têm o mesmo nome, então toda janela leva a cidade. Dono de outra unidade continua com a conta (o
 *   e-mail dele não fica livre). Quem decide é a API.
 * A11y: o botão diz a loja e a cidade; menu com role="menu"; o foco volta pro "⋯" ao fechar.
 */
"use client";

import { useRef, useState } from "react";

import type { AdminStoreItem, TrocarEmailDoDonoResponse } from "@radar/types";

import { FolhaOuBalao } from "@/features/flashcar/painel/FolhaOuBalao";
import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";
import { JanelaConfirmar } from "@/features/flashcar/painel/JanelaConfirmar";
import { usePopAberto } from "@/features/flashcar/painel/usePopAberto";
import { toFriendlyError } from "@/lib/error-messages";
import { storesApi } from "@/lib/stores-api";

import { TrocarEmailLoja } from "./TrocarEmailLoja";

/** ", com 5 carros e o acesso de 3 pessoas" (some o que for zero). */
function oQueSaiJunto(loja: AdminStoreItem): string {
  const partes: string[] = [];
  if (loja.vehicleCount > 0) {
    partes.push(loja.vehicleCount === 1 ? "1 carro" : `${loja.vehicleCount} carros`);
  }
  if (loja.peopleCount > 0) {
    partes.push(
      `o acesso de ${loja.peopleCount === 1 ? "1 pessoa" : `${loja.peopleCount} pessoas`}`,
    );
  }
  return partes.length > 0 ? `, com ${partes.join(" e ")}` : "";
}

export interface MenuLojaProps {
  loja: AdminStoreItem;
  ocupada: boolean;
  onEmailTrocado: (resposta: TrocarEmailDoDonoResponse) => void;
  onExcluida: () => void;
}

export function MenuLoja({
  loja,
  ocupada,
  onEmailTrocado,
  onExcluida,
}: MenuLojaProps): JSX.Element {
  const { aberto, setAberto, raiz } = usePopAberto();
  const [janela, setJanela] = useState<"email" | "excluir" | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const pedindo = useRef(false); // dois toques no mesmo instante: o estado ainda não chegou no botão
  const [erro, setErro] = useState<string | null>(null);
  const qual = `${loja.name} · ${loja.city}/${loja.state}`;

  const abrir = (qualJanela: "email" | "excluir") => (): void => {
    setAberto(false);
    setErro(null);
    setJanela(qualJanela);
  };

  const excluir = async (): Promise<void> => {
    if (pedindo.current) return;
    pedindo.current = true;
    setErro(null);
    setExcluindo(true);
    try {
      await storesApi.excluirLoja(loja.id);
      setJanela(null);
      onExcluida();
    } catch (err) {
      setErro(toFriendlyError(err));
    } finally {
      pedindo.current = false;
      setExcluindo(false);
    }
  };

  return (
    <div ref={raiz} className="pn-pop-raiz">
      <button
        type="button"
        className="mv-redondo"
        aria-label={`Mais ações de ${qual}`}
        aria-expanded={aberto}
        onClick={() => setAberto((a) => !a)}
        disabled={ocupada}
      >
        <IconeDuo nome="more" tamanho={20} tom="amarelo" />
      </button>
      <FolhaOuBalao
        aberto={aberto}
        onFechar={() => setAberto(false)}
        titulo={qual}
        classeBalao="pn-pop mv-pop"
        noComputador="janela"
        raiz={raiz}
      >
        <>
          {loja.ownerEmail && (
            <button type="button" role="menuitem" className="pn-pop-item" onClick={abrir("email")}>
              <IconeDuo nome="mail" tamanho={20} />
              Trocar e-mail
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            className="pn-pop-item mv-pop-excluir"
            onClick={abrir("excluir")}
          >
            <IconeDuo nome="trash" tamanho={20} />
            Excluir loja
          </button>
        </>
      </FolhaOuBalao>

      <TrocarEmailLoja
        aberta={janela === "email"}
        loja={loja}
        onFechar={() => setJanela(null)}
        onTrocou={onEmailTrocado}
      />
      <JanelaConfirmar
        aberta={janela === "excluir"}
        titulo="Excluir loja?"
        texto={
          <>
            <strong>{qual}</strong> sai do sistema{oQueSaiJunto(loja)}.{" "}
            {loja.ownerStoreCount > 1 ? "O CNPJ fica livre" : "O CNPJ e o e-mail ficam livres"} pra
            um cadastro novo. Não dá pra desfazer por aqui.
          </>
        }
        digitar="EXCLUIR"
        rotuloConfirmar="Excluir loja"
        carregando={excluindo}
        erro={erro}
        onConfirmar={() => void excluir()}
        onCancelar={() => setJanela(null)}
      />
    </div>
  );
}
