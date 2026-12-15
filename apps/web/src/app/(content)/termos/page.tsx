/**
 * Página Termos de Uso
 * Propósito: termos de uso da plataforma Flashcar.
 * Contexto: rota /termos, route group (content).
 * ATENÇÃO: RASCUNHO — precisa de revisão jurídica antes de publicar.
 *   Trechos com <span className="content-fill"> devem ser preenchidos.
 */
import type { Metadata } from "next";
import Link from "next/link";

import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";

export const metadata: Metadata = {
  title: "Termos de Uso — Flashcar",
  description: "Termos e condições de uso da plataforma Flashcar.",
};

export default function TermosPage() {
  return (
    <>
      <span className="content-eyebrow">Legal</span>
      <h1>Termos de Uso</h1>
      <p className="content-updated">
        Última atualização: <span className="content-fill">[data]</span>
      </p>

      <div className="content-draft">
        <IconeDuo nome="alerta" tamanho={24} />
        <p>
          <strong>Rascunho para revisão jurídica.</strong> Este texto é um modelo inicial e não
          substitui a análise de um advogado. Revise antes de publicar e preencha os campos
          destacados.
        </p>
      </div>

      <h2>1. Aceitação dos termos</h2>
      <p>
        Ao acessar ou usar a Flashcar (&ldquo;plataforma&rdquo;), operada por{" "}
        <span className="content-fill">[razão social]</span>, CNPJ{" "}
        <span className="content-fill">[CNPJ]</span> (&ldquo;Flashcar&rdquo;, &ldquo;nós&rdquo;),
        você concorda com estes Termos de Uso. Se não concordar, não utilize a plataforma.
      </p>

      <h2>2. O que é a Flashcar</h2>
      <p>
        A Flashcar é uma plataforma que conecta compradores e revendedores a lojas e revendas que
        anunciam veículos. A Flashcar <strong>não é parte das negociações</strong> entre usuários e
        lojas e <strong>não intermedeia pagamentos</strong>: a negociação e o pagamento ocorrem
        diretamente entre o comprador e a loja anunciante.
      </p>

      <h2>3. Cadastro e conta</h2>
      <ul>
        <li>
          Você deve fornecer informações verdadeiras e mantê-las atualizadas (incluindo CPF/CNPJ
          quando exigido).
        </li>
        <li>
          Você é responsável por manter a confidencialidade das suas credenciais e por todas as
          atividades da sua conta.
        </li>
        <li>É necessário ter capacidade civil e, no caso de lojas, CNPJ ativo para anunciar.</li>
      </ul>

      <h2>4. Planos e assinatura</h2>
      <p>
        O acesso aos planos da Flashcar se dá por <strong>assinatura</strong>, com{" "}
        <strong>renovação automática</strong> até o cancelamento. Você pode cancelar a renovação a
        qualquer momento nas configurações da conta; o cancelamento encerra a renovação futura, sem
        reembolso do período já pago, salvo quando exigido por lei. Valores e condições dos planos:{" "}
        <span className="content-fill">[detalhar]</span>.
      </p>

      <h2>5. Anúncios e responsabilidade das lojas</h2>
      <ul>
        <li>
          Os anúncios, preços, fotos e condições são de responsabilidade exclusiva das lojas que os
          publicam.
        </li>
        <li>
          Os anúncios podem ser alterados ou removidos pelas lojas a qualquer momento, sem aviso
          prévio.
        </li>
        <li>
          A Flashcar destaca oportunidades abaixo da tabela FIPE, mas <strong>não garante</strong>{" "}
          quantidade mínima de veículos nessa condição nem percentual mínimo de desconto.
        </li>
      </ul>

      <h2>6. Uso aceitável</h2>
      <p>
        É proibido usar a plataforma para fins ilícitos, publicar informações falsas, violar
        direitos de terceiros, extrair dados de forma automatizada (scraping) ou tentar burlar
        controles de segurança e de acesso.
      </p>

      <h2>7. Propriedade intelectual</h2>
      <p>
        A marca, o software, o layout e os conteúdos da Flashcar são protegidos e não podem ser
        copiados ou reutilizados sem autorização. O conteúdo dos anúncios pertence às lojas
        anunciantes.
      </p>

      <h2>8. Limitação de responsabilidade</h2>
      <p>
        A Flashcar é disponibilizada &ldquo;no estado em que se encontra&rdquo;. Não nos
        responsabilizamos por negociações, defeitos, vícios ou prejuízos decorrentes de transações
        realizadas diretamente entre usuários e lojas.{" "}
        <span className="content-fill">[ajustar conforme orientação jurídica]</span>
      </p>

      <h2>9. Alterações dos termos</h2>
      <p>
        Podemos atualizar estes Termos periodicamente. Mudanças relevantes serão comunicadas na
        plataforma. O uso continuado após a atualização representa concordância.
      </p>

      <h2>10. Lei aplicável e foro</h2>
      <p>
        Estes Termos são regidos pelas leis do Brasil. Fica eleito o foro da comarca de{" "}
        <span className="content-fill">[cidade/UF]</span>, salvo competência legal diversa (ex.:
        foro do consumidor).
      </p>

      <h2>11. Contato</h2>
      <p>
        Dúvidas sobre estes Termos? Fale com a gente em{" "}
        <Link href="/contato">nossa página de contato</Link>.
      </p>
    </>
  );
}
