/**
 * Página Política de Privacidade
 * Propósito: política de privacidade (LGPD) da Flashcar.
 * Contexto: rota /privacidade, route group (content).
 * ATENÇÃO: RASCUNHO — precisa de revisão jurídica / do encarregado (DPO)
 *   antes de publicar. Deve refletir a prática REAL de tratamento de dados.
 */
import type { Metadata } from "next";
import Link from "next/link";

import { IconeDuo } from "@/features/flashcar/painel/IconeDuo";

export const metadata: Metadata = {
  title: "Política de Privacidade — Flashcar",
  description: "Como a Flashcar coleta, usa e protege seus dados pessoais (LGPD).",
};

export default function PrivacidadePage() {
  return (
    <>
      <span className="content-eyebrow">Legal</span>
      <h1>Política de Privacidade</h1>
      <p className="content-updated">
        Última atualização: <span className="content-fill">[data]</span>
      </p>

      <div className="content-draft">
        <IconeDuo nome="alerta" tamanho={24} />
        <p>
          <strong>Rascunho para revisão jurídica.</strong> Este modelo cobre os pontos da LGPD, mas
          precisa ser revisado por um advogado / encarregado (DPO) e ajustado para refletir
          exatamente como os dados são tratados na prática. Preencha os campos destacados.
        </p>
      </div>

      <h2>1. Quem é o controlador</h2>
      <p>
        O controlador dos dados é <span className="content-fill">[razão social]</span>, CNPJ{" "}
        <span className="content-fill">[CNPJ]</span>. Encarregado pelo tratamento de dados (DPO):{" "}
        <span className="content-fill">[nome / e-mail do encarregado]</span>.
      </p>

      <h2>2. Dados que coletamos</h2>
      <ul>
        <li>
          <strong>Cadastro:</strong> nome, e-mail, telefone, CPF e/ou CNPJ, senha (armazenada de
          forma cifrada).
        </li>
        <li>
          <strong>Dados da loja:</strong> nome da loja, endereço, dados de contato e veículos
          anunciados.
        </li>
        <li>
          <strong>Uso da plataforma:</strong> anúncios visualizados, buscas, interesses e
          interações.
        </li>
        <li>
          <strong>Dados técnicos:</strong> endereço IP, dispositivo, navegador e cookies necessários
          ao funcionamento.
        </li>
      </ul>

      <h2>3. Para que usamos</h2>
      <ul>
        <li>
          Prestar o serviço: criar conta, publicar anúncios, conectar comprador e loja, gerar leads.
        </li>
        <li>Verificar identidade e CNPJ das lojas (segurança e confiança).</li>
        <li>Enviar comunicações transacionais (ex.: verificação por e-mail, convites, avisos).</li>
        <li>Melhorar a plataforma e a inteligência de preço.</li>
        <li>Cumprir obrigações legais e prevenir fraudes.</li>
      </ul>

      <h2>4. Base legal (LGPD)</h2>
      <p>
        Tratamos dados com base em: execução de contrato (prestação do serviço), consentimento
        (quando aplicável), cumprimento de obrigação legal e legítimo interesse (segurança e
        melhoria), conforme a Lei nº 13.709/2018.
      </p>

      <h2>5. Compartilhamento</h2>
      <p>Compartilhamos dados apenas quando necessário, com:</p>
      <ul>
        <li>
          <strong>Lojas anunciantes:</strong> dados de contato do interessado são compartilhados
          para viabilizar a negociação.
        </li>
        <li>
          <strong>Provedores de infraestrutura:</strong> hospedagem e banco de dados{" "}
          <span className="content-fill">(ex.: Supabase, região São Paulo)</span> e envio de e-mails{" "}
          <span className="content-fill">(ex.: Resend)</span>.
        </li>
        <li>
          <strong>Autoridades:</strong> quando exigido por lei ou ordem judicial.
        </li>
      </ul>
      <p>Não vendemos seus dados pessoais.</p>

      <h2>6. Armazenamento e segurança</h2>
      <p>
        Os dados são armazenados em servidores no Brasil{" "}
        <span className="content-fill">(confirmar região)</span> e protegidos por medidas técnicas
        como cifragem de senhas e controle de acesso. Nenhum sistema é 100% infalível, mas
        trabalhamos para reduzir riscos.
      </p>

      <h2>7. Seus direitos</h2>
      <p>Nos termos da LGPD, você pode solicitar a qualquer momento:</p>
      <ul>
        <li>Confirmação e acesso aos seus dados;</li>
        <li>Correção de dados incompletos ou desatualizados;</li>
        <li>Anonimização, bloqueio ou eliminação de dados desnecessários;</li>
        <li>Portabilidade e informação sobre compartilhamento;</li>
        <li>Revogação do consentimento e exclusão da conta.</li>
      </ul>
      <p>
        Para exercer seus direitos, contate o encarregado em{" "}
        <span className="content-fill">[e-mail do encarregado]</span>.
      </p>

      <h2>8. Retenção</h2>
      <p>
        Mantemos os dados pelo tempo necessário às finalidades acima e ao cumprimento de obrigações
        legais. Após esse período, são eliminados ou anonimizados.
      </p>

      <h2>9. Cookies</h2>
      <p>
        Usamos cookies necessários ao funcionamento e, quando aplicável, cookies de análise. Você
        pode gerenciá-los nas configurações do navegador.{" "}
        <span className="content-fill">[detalhar se houver analytics/terceiros]</span>
      </p>

      <h2>10. Alterações</h2>
      <p>Esta Política pode ser atualizada. Mudanças relevantes serão comunicadas na plataforma.</p>

      <h2>11. Contato</h2>
      <p>
        Dúvidas sobre privacidade? Fale com a gente em{" "}
        <Link href="/contato">nossa página de contato</Link>.
      </p>
    </>
  );
}
