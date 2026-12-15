/**
 * useVoltarDoCelular — o "voltar" do celular (e do navegador) dentro do Cadastrar veículo (15/12/2026).
 *
 * Por quê: o gesto de voltar saía do cadastro e jogava fora as fotos já recortadas. Agora quem decide é o cadastro
 *   (`aoVoltar`: passo anterior, fechar o recorte ou perguntar se quer sair).
 * Como: o cadastro ocupa uma entrada a mais no histórico, com o mesmo endereço. O "voltar" cai na de baixo e a gente põe
 *   a de cima de novo.
 * Regras importantes: só se sai do cadastro por `deixar`, que tira as entradas dele do histórico. Sem isto o "voltar"
 *   de Meus veículos reabria o cadastro, e de lá caía em Meus veículos outra vez, sem fim.
 */
"use client";

import { useCallback, useEffect, useRef } from "react";

import { semBase } from "@/lib/base";

const CADASTRO = "/app/cadastrar-veiculo";
const LISTA = "/app/meus-veiculos";
/** Marca, no histórico, a entrada que o cadastro acrescentou. */
const MARCA = "entradaDoCadastro";

/** O histórico que o navegador deixa ler (Chrome, Edge e Safari novos); nos outros, vale só a MARCA. */
interface HistoricoLegivel {
  currentEntry?: { index: number } | null;
  entries(): { url: string | null }[];
}

const naEntradaAMais = (): boolean =>
  !!(window.history.state as Record<string, unknown> | null)?.[MARCA];

export function useVoltarDoCelular(aoVoltar: () => void, irPraLista: () => void): () => void {
  const saindo = useRef(false);
  const acao = useRef(aoVoltar);
  acao.current = aoVoltar;

  useEffect(() => {
    const segurar = (): void => {
      if (naEntradaAMais()) return; // recarregou a página dentro do cadastro: já está nela
      window.history.pushState({ ...window.history.state, [MARCA]: true }, "");
    };
    segurar();
    const voltou = (): void => {
      if (saindo.current || naEntradaAMais()) return;
      segurar();
      acao.current();
    };
    window.addEventListener("popstate", voltou);
    return () => window.removeEventListener("popstate", voltou);
  }, []);

  return useCallback((): void => {
    if (saindo.current) return;
    saindo.current = true;

    const historico = (window as unknown as { navigation?: HistoricoLegivel }).navigation;
    const aqui = historico?.currentEntry?.index ?? -1;
    const caminho = (i: number): string | null => {
      const url = i >= 0 ? historico?.entries()[i]?.url : null;
      return url ? semBase(new URL(url).pathname) : null;
    };
    // quantas entradas do cadastro há embaixo desta
    let doCadastro = aqui < 0 && naEntradaAMais() ? 1 : 0;
    while (caminho(aqui - doCadastro - 1) === CADASTRO) doCadastro += 1;

    // veio de Meus veículos: volta pra ela, e o histórico fica como se o cadastro não tivesse passado por ali
    if (aqui >= 0 && caminho(aqui - doCadastro - 1) === LISTA) {
      window.history.go(-(doCadastro + 1));
      return;
    }
    if (doCadastro === 0) {
      irPraLista();
      return;
    }
    // veio de outro lugar: desce até a primeira entrada do cadastro, e a lista entra no lugar dela
    const chegou = (): void => {
      clearTimeout(prazo);
      window.removeEventListener("popstate", chegou);
      irPraLista();
    };
    const prazo = setTimeout(chegou, 500);
    window.addEventListener("popstate", chegou);
    window.history.go(-doCadastro);
  }, [irPraLista]);
}
