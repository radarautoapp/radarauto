/**
 * Página Contato
 * Propósito: canais de contato do RadarAuto (e-mail / suporte).
 * Contexto: rota /contato, route group (content).
 * Nota: sem formulário funcional — um form de verdade exige endpoint no
 *   backend (módulo email). Aqui usamos canais diretos (mailto).
 */
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contato — RadarAuto",
  description: "Fale com o RadarAuto: dúvidas, parcerias e suporte.",
};

export default function ContatoPage() {
  return (
    <>
      <span className="content-eyebrow">Contato</span>
      <h1>Fale com o RadarAuto</h1>
      <p className="content-updated">Respondemos em horário comercial, de segunda a sexta.</p>

      <p>
        Tem uma dúvida, quer anunciar sua loja ou propor uma parceria? Escolha o canal abaixo que a
        gente te responde.
      </p>

      <div className="content-cards">
        <div className="content-card">
          <i className="ti ti-mail" aria-hidden="true" />
          <h3>Suporte e dúvidas</h3>
          <p>Ajuda com conta, anúncios ou pagamentos.</p>
          {/* PREENCHER: confirmar o e-mail real de suporte */}
          <a href="mailto:contato@radarauto.app">contato@radarauto.app</a>
        </div>
        <div className="content-card">
          <i className="ti ti-briefcase" aria-hidden="true" />
          <h3>Parcerias e imprensa</h3>
          <p>Quer trabalhar com a gente ou falar com a equipe.</p>
          {/* PREENCHER: confirmar o e-mail real de parcerias */}
          <a href="mailto:parcerias@radarauto.app">parcerias@radarauto.app</a>
        </div>
      </div>

      <h2>É lojista e quer anunciar?</h2>
      <p>
        A forma mais rápida é criar sua conta e cadastrar a loja direto na plataforma. É só{" "}
        <a href="/cadastro">criar uma conta de lojista</a> e começar.
      </p>
    </>
  );
}
