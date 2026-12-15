/**
 * useUnidadeTrocada — a pessoa trocou de loja em outra aba (a API recusou com UNIT_CHANGED; 15/12/2026).
 *
 * A sessão é uma só por navegador: esta aba ainda mostra a loja antiga. Sem nada preenchido, recarrega já na loja nova;
 * com algo digitado (ou no Cadastrar veículo, com fotos), fica como está e a tela mostra o aviso — a pessoa volta pra
 * loja certa pelo menu e não perde nada. Nunca grava na loja errada.
 */
import { useEffect } from "react";

import { UNIDADE_TROCADA_EVENT } from "./api";
import { comBase } from "./base";
import { temAlgoPreenchido } from "./useVersaoNova";

export function useUnidadeTrocada(): void {
  useEffect(() => {
    const recarregar = (): void => {
      if (!temAlgoPreenchido()) window.location.assign(comBase("/app"));
    };
    window.addEventListener(UNIDADE_TROCADA_EVENT, recarregar);
    return () => window.removeEventListener(UNIDADE_TROCADA_EVENT, recarregar);
  }, []);
}
