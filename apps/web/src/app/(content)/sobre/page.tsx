/**
 * Página Sobre
 * Propósito: apresenta a Flashcar (o que é, pra quem, como funciona).
 * Contexto: rota /sobre, dentro do route group (content).
 */
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Sobre — Flashcar",
  description:
    "A Flashcar é a plataforma de carros para lojistas e revendas: anuncie, receba interessados e garimpe oportunidades com transparência de preço vs FIPE.",
};

export default function SobrePage() {
  return (
    <>
      <span className="content-eyebrow">Sobre</span>
      <h1>Sobre a Flashcar</h1>
      <p className="content-updated">
        Plataforma de inteligência automotiva &middot; Feito no Brasil
      </p>

      <p>
        A Flashcar é uma plataforma de carros feita para <strong>lojistas e revendas</strong>.
        Reunimos, num só lugar, o estoque de lojas verificadas de todo o Brasil e damos as
        ferramentas pra vender mais rápido e comprar melhor — com transparência de preço em relação
        à tabela FIPE em cada anúncio.
      </p>

      <h2>Por que existimos</h2>
      <p>
        Comprar e vender carro ainda depende de muito achismo: o vendedor não sabe por quanto
        anunciar e o comprador não sabe se o preço é justo. A Flashcar ataca os dois lados — mostra
        como cada veículo se compara à FIPE e usa inteligência de preço pra sugerir o valor ideal de
        anúncio.
      </p>

      <h2>O que a plataforma faz</h2>
      <ul>
        <li>
          <strong>Gira o estoque:</strong> lojas anunciam seus veículos e alcançam compradores de
          todo o país.
        </li>
        <li>
          <strong>Garimpa oportunidades:</strong> o radar destaca carros abaixo da FIPE para quem
          compra pra revender.
        </li>
        <li>
          <strong>Preço inteligente:</strong> sugestão de preço por IA para anunciar, e análise de
          preço para comprar bem.
        </li>
        <li>
          <strong>Interessados qualificados:</strong> compradores falam direto com as lojas, sem
          intermediário.
        </li>
        <li>
          <strong>Lojas verificadas:</strong> anúncios apenas de revendas cadastradas e com CNPJ
          verificado.
        </li>
      </ul>

      <h2>Como funciona a negociação</h2>
      <p>
        A Flashcar conecta compradores e lojas, mas <strong>não intermedeia pagamentos</strong>: a
        negociação e o pagamento acontecem diretamente entre o comprador e a loja anunciante. Os
        preços e as condições dos anúncios são definidos pelas próprias lojas.
      </p>

      <h2>Fale com a gente</h2>
      <p>
        Quer anunciar, virar parceiro ou tirar uma dúvida? Acesse a nossa{" "}
        <Link href="/contato">página de contato</Link>.
      </p>
    </>
  );
}
