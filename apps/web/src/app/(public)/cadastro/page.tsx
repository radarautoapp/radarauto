/**
 * /cadastro — cadastro do site público, só de REVENDEDOR (desde 09/12/2026).
 *
 * Lojista não se cadastra por aqui: o admin convida por e-mail em Lojistas e o lojista abre
 * /convite-loja/[token]. O passo a passo (e o visual "Cadastro · Vitrine" do canvas) fica em
 * `_components/AssistenteCadastro.tsx`, que as duas páginas usam.
 */
"use client";

import { AssistenteCadastro } from "./_components/AssistenteCadastro";

export default function CadastroPage(): JSX.Element {
  return <AssistenteCadastro modo="revendedor" />;
}
