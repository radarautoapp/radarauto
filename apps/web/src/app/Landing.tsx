/**
 * Landing.tsx — Página inicial pública do RadarAuto (foco lojista).
 * Cores sólidas, ritmo alternado: hero azul -> stats azul-escuro ->
 * como funciona branco -> garimpo azul -> vender laranja -> CTA azul-escuro.
 */

"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";

export function Landing() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const els = Array.from(root.querySelectorAll<HTMLElement>(".lp-anim"));
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -60px 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="lp" ref={rootRef}>
      {/* ===== HERO (azul) ===== */}
      <section className="lp-hero">
        <header className="lp-header">
          <div className="lp-wrap lp-nav">
            <img src="/logo-white.svg" alt="RadarAuto" className="lp-logo-img" />
            <nav className="lp-nav-links">
              <a href="#como-funciona">Como funciona</a>
              <a href="#comprar">Garimpar</a>
              <a href="#vender">Vender</a>
              <a href="#planos">Planos</a>
            </nav>
            <div className="lp-nav-cta">
              <Link href="/login" className="lp-btn lp-btn-ol-light">
                Entrar
              </Link>
              <Link href="/cadastro" className="lp-btn lp-btn-white">
                Cadastrar
              </Link>
            </div>
          </div>
        </header>

        <div className="lp-wrap lp-hero-inner">
          <div className="lp-anim lp-anim-left">
            <span className="lp-badge">
              <span className="dot" />
              Feito para lojistas e revendas
            </span>
            <h1 className="lp-h1">
              Gire seu estoque e <span className="hl">garimpe oportunidades</span>
            </h1>
            <p className="lp-hero-sub">
              Anuncie pra compradores de todo o Brasil e ache carros abaixo da FIPE pra revender —
              com preço inteligente, leads qualificados e lojas verificadas.
            </p>
            <div className="lp-hero-ctas">
              <Link href="/cadastro" className="lp-btn lp-btn-orange lp-btn-lg">
                Cadastre sua loja
              </Link>
              <a href="#como-funciona" className="lp-btn lp-btn-ol-light lp-btn-lg">
                Como funciona
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ===== STATS (azul-escuro) ===== */}
      <section className="lp-stats">
        <div className="lp-wrap lp-stats-grid lp-anim lp-stagger">
          <div className="lp-stat">
            <div className="lp-stat-num orange">27</div>
            <div className="lp-stat-label">estados atendidos</div>
          </div>
          <div className="lp-stat">
            <div className="lp-stat-num">5.571</div>
            <div className="lp-stat-label">cidades no Brasil</div>
          </div>
          <div className="lp-stat">
            <div className="lp-stat-num">107</div>
            <div className="lp-stat-label">marcas no catálogo</div>
          </div>
          <div className="lp-stat">
            <div className="lp-stat-num orange">100%</div>
            <div className="lp-stat-label">lojas verificadas</div>
          </div>
        </div>
      </section>

      {/* ===== COMO FUNCIONA (branco, passos em zigue-zague) ===== */}
      <section className="lp-section white" id="como-funciona">
        <div className="lp-wrap lp-center lp-anim">
          <span className="lp-eyebrow">
            <i className="ti ti-route" />
            Simples assim
          </span>
          <h2 className="lp-h2">Como funciona pra sua loja</h2>
          <p className="lp-intro">
            Da publicação do anúncio ao carro vendido — e, no caminho, as oportunidades pra você
            comprar e revender.
          </p>
        </div>

        <div className="lp-wrap lp-hiw">
          {/* passo 1 — ícone à esquerda */}
          <div className="lp-hiw-row lp-anim lp-anim-left">
            <div className="lp-hiw-icon blue">
              <i className="ti ti-building-store" />
            </div>
            <div className="lp-hiw-divider blue" />
            <div className="lp-hiw-body">
              <span className="lp-hiw-num blue">#1</span>
              <h3>Cadastre sua loja</h3>
              <p>
                Crie a conta da loja e verifique seu CNPJ. Mais credibilidade pra você e mais
                segurança pro comprador.
              </p>
            </div>
          </div>

          {/* passo 2 — ícone à direita */}
          <div className="lp-hiw-row reverse lp-anim lp-anim-right">
            <div className="lp-hiw-icon orange">
              <i className="ti ti-tag" />
            </div>
            <div className="lp-hiw-divider orange" />
            <div className="lp-hiw-body">
              <span className="lp-hiw-num orange">#2</span>
              <h3>Anuncie com preço inteligente</h3>
              <p>
                Cadastre os veículos com fotos e dados. O RadarAuto sugere o preço ideal pra girar
                mais rápido.
              </p>
            </div>
          </div>

          {/* passo 3 — ícone à esquerda */}
          <div className="lp-hiw-row lp-anim lp-anim-left">
            <div className="lp-hiw-icon blue">
              <i className="ti ti-target-arrow" />
            </div>
            <div className="lp-hiw-divider blue" />
            <div className="lp-hiw-body">
              <span className="lp-hiw-num blue">#3</span>
              <h3>Receba leads qualificados</h3>
              <p>
                Compradores de todo o Brasil encontram seus carros e falam direto com você, sem
                intermediário.
              </p>
            </div>
          </div>

          {/* passo 4 — ícone à direita */}
          <div className="lp-hiw-row reverse lp-anim lp-anim-right">
            <div className="lp-hiw-icon orange">
              <i className="ti ti-radar" />
            </div>
            <div className="lp-hiw-divider orange" />
            <div className="lp-hiw-body">
              <span className="lp-hiw-num orange">#4</span>
              <h3>Garimpe oportunidades</h3>
              <p>
                Use o radar pra achar carros abaixo da FIPE em todo o país e abastecer seu estoque
                com margem.
              </p>
            </div>
          </div>

          {/* passo 5 — ícone à esquerda */}
          <div className="lp-hiw-row lp-anim lp-anim-left">
            <div className="lp-hiw-icon green">
              <i className="ti ti-chart-line" />
            </div>
            <div className="lp-hiw-divider green" />
            <div className="lp-hiw-body">
              <span className="lp-hiw-num green">#5</span>
              <h3>Gire e acompanhe</h3>
              <p>
                Veja visualizações, leads e o desempenho de cada anúncio. Venda mais rápido e
                repita.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ===== COMPRADOR (azul) ===== */}
      <section className="lp-split-sec blue" id="comprar">
        <div className="lp-wrap lp-split blue-txt">
          <div className="lp-anim lp-anim-left">
            <span className="lp-eyebrow light">
              <i className="ti ti-radar" />
              Para garimpar
            </span>
            <h2 className="lp-h2 white">Compre abaixo da FIPE pra revender</h2>
            <p className="lp-intro light">
              O radar mostra os carros mais baratos que a tabela em todo o Brasil. Você garimpa as
              melhores oportunidades e revende com margem.
            </p>
            <ul className="lp-feat-list">
              <li>
                <span className="lp-feat-ic">
                  <i className="ti ti-trending-down" />
                </span>
                <span className="lp-feat-txt">
                  <strong>Abaixo da FIPE, destacado</strong>
                  <span>Veja quanto cada carro está abaixo da tabela e a margem possível.</span>
                </span>
              </li>
              <li>
                <span className="lp-feat-ic">
                  <i className="ti ti-brain" />
                </span>
                <span className="lp-feat-txt">
                  <strong>Análise de preço por IA</strong>
                  <span>Saiba se é oportunidade de verdade antes de comprar.</span>
                </span>
              </li>
              <li>
                <span className="lp-feat-ic">
                  <i className="ti ti-shield-check" />
                </span>
                <span className="lp-feat-txt">
                  <strong>Lojas verificadas</strong>
                  <span>Negocie com revendas cadastradas e verificadas. Mais segurança.</span>
                </span>
              </li>
            </ul>
            <Link href="/cadastro" className="lp-btn lp-btn-white lp-btn-lg">
              Quero garimpar
            </Link>
          </div>
          <div className="lp-split-visual lp-anim lp-anim-right">
            <div className="lp-vpanel blue">
              <div className="lp-vpanel-label">ANÁLISE RADARAUTO</div>
              <h3 className="lp-carcard-name" style={{ color: "#fff", marginBottom: 4 }}>
                Honda Civic 2021
              </h3>
              <p style={{ fontSize: 13, color: "#a9c2f7", margin: "0 0 16px" }}>
                2.0 EXL · 38.000 km
              </p>
              <div className="lp-gauge">
                <span className="lp-gauge-zone g" />
                <span className="lp-gauge-zone y" />
                <span className="lp-gauge-zone r" />
                <div className="lp-gauge-pin">
                  <span className="lp-gauge-tip">−13%</span>
                </div>
              </div>
              <div className="lp-gauge-labels">
                <span className="on">Ótimo preço</span>
                <span>Na média</span>
                <span>Caro</span>
              </div>
              <div className="lp-gauge-prices">
                <span className="p1">R$ 112.000</span>
                <span className="p2">R$ 128.500</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== LOJISTA (laranja) ===== */}
      <section className="lp-split-sec orange" id="vender">
        <div className="lp-wrap lp-split reverse orange-txt">
          <div className="lp-anim lp-anim-right">
            <span className="lp-eyebrow light-orange">
              <i className="ti ti-building-store" />
              Para vender
            </span>
            <h2 className="lp-h2 white">Gire seu estoque com mais velocidade</h2>
            <p className="lp-intro light-orange">
              Coloque seus veículos na frente de compradores que querem exatamente o que você tem —
              e prontos pra fechar.
            </p>
            <ul className="lp-feat-list">
              <li>
                <span className="lp-feat-ic">
                  <i className="ti ti-bolt" />
                </span>
                <span className="lp-feat-txt">
                  <strong>Anuncie em segundos</strong>
                  <span>Cadastre com fotos, dados e preço. Seu anúncio no ar na hora.</span>
                </span>
              </li>
              <li>
                <span className="lp-feat-ic">
                  <i className="ti ti-target-arrow" />
                </span>
                <span className="lp-feat-txt">
                  <strong>Leads qualificados</strong>
                  <span>Receba contatos de quem realmente quer comprar.</span>
                </span>
              </li>
              <li>
                <span className="lp-feat-ic">
                  <i className="ti ti-tag" />
                </span>
                <span className="lp-feat-txt">
                  <strong>Preço recomendado por IA</strong>
                  <span>O RadarAuto sugere o preço ideal pra vender rápido.</span>
                </span>
              </li>
            </ul>
            <Link href="/cadastro" className="lp-btn lp-btn-white-orange lp-btn-lg">
              Quero anunciar
            </Link>
          </div>
          <div className="lp-split-visual lp-anim lp-anim-left">
            <div className="lp-vpanel orange">
              <div className="lp-listing">
                <div className="lp-listing-img">
                  <img src="/corolla-card.webp" alt="Toyota Corolla 2023" />
                  <span className="lp-listing-badge">
                    <i className="ti ti-rosette-discount-check" />
                    Loja verificada
                  </span>
                </div>
                <div className="lp-listing-body">
                  <div className="lp-listing-top">
                    <div>
                      <h3 className="lp-listing-name">Toyota Corolla 2023</h3>
                      <p className="lp-listing-meta">28.000 km · Automático · SP</p>
                    </div>
                    <span className="lp-listing-status">No ar</span>
                  </div>
                  <div className="lp-listing-ai">
                    <div className="lp-listing-ai-head">
                      <i className="ti ti-sparkles" />
                      Preço sugerido pela IA
                    </div>
                    <div className="lp-listing-ai-row">
                      <span className="lp-listing-ai-price">R$ 124.900</span>
                      <span className="lp-listing-ai-tag">vende rápido</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== DIFERENCIAIS (branco) ===== */}
      <section className="lp-section soft">
        <div className="lp-wrap lp-center lp-anim">
          <span className="lp-eyebrow">
            <i className="ti ti-stars" />
            Por que RadarAuto
          </span>
          <h2 className="lp-h2">Tudo que sua loja precisa</h2>
          <p className="lp-intro">Anúncio, leads, garimpo e inteligência de preço, num lugar só.</p>
          <div className="lp-bento lp-anim lp-stagger lp-anim-up-scale">
            <div className="lp-bento-card big">
              <div className="lp-bento-ic blue">
                <i className="ti ti-radar" />
              </div>
              <h3>Radar de oportunidades</h3>
              <p>
                Os carros abaixo da FIPE de todo o Brasil, destacados pra você garimpar e revender
                com margem. É o coração da plataforma.
              </p>
            </div>
            <div className="lp-bento-card wide">
              <div className="lp-bento-ic green">
                <i className="ti ti-brain" />
              </div>
              <div className="lp-bento-txt">
                <h3>Inteligência de preço</h3>
                <p>
                  Preço sugerido pra anunciar e analisado pra comprar bem, cruzando mercado e FIPE.
                </p>
              </div>
            </div>
            <div className="lp-bento-card">
              <div className="lp-bento-ic orange">
                <i className="ti ti-shield-check" />
              </div>
              <h3>Lojas verificadas</h3>
              <p>Negocie com revendas cadastradas e verificadas.</p>
            </div>
            <div className="lp-bento-card">
              <div className="lp-bento-ic blue">
                <i className="ti ti-filter" />
              </div>
              <h3>Filtros poderosos</h3>
              <p>Marca, ano, km, câmbio, região e preço.</p>
            </div>
            <div className="lp-bento-card wide">
              <div className="lp-bento-ic orange">
                <i className="ti ti-chart-line" />
              </div>
              <div className="lp-bento-txt">
                <h3>Analytics pra lojista</h3>
                <p>Acompanhe visualizações, leads e o desempenho dos seus anúncios.</p>
              </div>
            </div>
            <div className="lp-bento-card wide">
              <div className="lp-bento-ic blue">
                <i className="ti ti-device-mobile" />
              </div>
              <div className="lp-bento-txt">
                <h3>Tudo no seu celular</h3>
                <p>Anuncie, responda leads e garimpe de qualquer lugar.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== PLANOS (branco) ===== */}
      <section className="lp-section white" id="planos">
        <div className="lp-wrap lp-center lp-anim">
          <span className="lp-eyebrow">
            <i className="ti ti-rosette-discount-check" />
            Planos
          </span>
          <h2 className="lp-h2">Escolha seu plano</h2>
          <p className="lp-intro">
            Um pra quem quer comprar, e um pra quem vende, compra e garimpa.
          </p>
          <div className="lp-plans lp-anim lp-stagger">
            <div className="lp-plan">
              <h3 className="lp-plan-name">Revendedor</h3>
              <p className="lp-plan-desc">
                Pra quem quer comprar: acesso total ao catálogo e às lojas.
              </p>
              <ul>
                <li>
                  <i className="ti ti-check" />
                  Catálogo completo, de todo o Brasil
                </li>
                <li>
                  <i className="ti ti-check" />
                  Preço, fotos e comparação com a FIPE
                </li>
                <li>
                  <i className="ti ti-check" />
                  Contato das lojas: nome, endereço e telefone
                </li>
                <li>
                  <i className="ti ti-check" />
                  Fale direto com a loja
                </li>
              </ul>
              <Link
                href="/cadastro"
                className="lp-btn lp-btn-ol-dark lp-btn-lg"
                style={{ width: "100%" }}
              >
                Quero comprar
              </Link>
            </div>
            <div className="lp-plan featured">
              <span className="lp-plan-tag">Completo</span>
              <h3 className="lp-plan-name">Lojista</h3>
              <p className="lp-plan-desc">
                Pra quem tem loja: venda, compre e gerencie tudo num lugar só.
              </p>
              <ul>
                <li>
                  <i className="ti ti-check" />
                  Tudo do plano Revendedor
                </li>
                <li>
                  <i className="ti ti-check" />
                  Anuncie seus veículos
                </li>
                <li>
                  <i className="ti ti-check" />
                  Preço sugerido por IA
                </li>
                <li>
                  <i className="ti ti-check" />
                  Leads qualificados
                </li>
                <li>
                  <i className="ti ti-check" />
                  Radar de oportunidades (garimpo)
                </li>
                <li>
                  <i className="ti ti-check" />
                  Analytics e gestão de funcionários
                </li>
              </ul>
              <Link
                href="/cadastro"
                className="lp-btn lp-btn-blue lp-btn-lg"
                style={{ width: "100%" }}
              >
                Cadastre sua loja
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ===== DEPOIMENTOS (cinza claro, carrossel automatico) ===== */}
      <section className="lp-section soft" id="depoimentos">
        <div className="lp-wrap lp-center lp-anim">
          <span className="lp-eyebrow">
            <i className="ti ti-message-2-heart" />
            Quem já usa
          </span>
          <h2 className="lp-h2">Lojistas e revendedores aprovam</h2>
          <p className="lp-intro">O que quem vende e garimpa no RadarAuto tem a dizer.</p>
        </div>
        <div className="lp-depo-marquee lp-anim">
          <div className="lp-depo-track">
            <div className="lp-depo-set">
              <figure className="lp-depo">
                <blockquote>
                  Anunciei o estoque na segunda e na quarta já tinha três leads pra responder. O
                  preço sugerido pela IA tirou o achismo da precificação.
                </blockquote>
                <figcaption>
                  <span className="lp-depo-av">MC</span>
                  <span className="lp-depo-who">
                    <strong>Marcos C.</strong>
                    <span>Lojista · São Paulo/SP</span>
                  </span>
                </figcaption>
              </figure>
              <figure className="lp-depo">
                <blockquote>
                  Garimpo pelo radar toda manhã. Já fechei dois carros abaixo da FIPE em outra
                  cidade e revendi com margem boa.
                </blockquote>
                <figcaption>
                  <span className="lp-depo-av">AP</span>
                  <span className="lp-depo-who">
                    <strong>Ana P.</strong>
                    <span>Revendedora · Curitiba/PR</span>
                  </span>
                </figcaption>
              </figure>
              <figure className="lp-depo">
                <blockquote>
                  O que mais me ganhou foi ver o desempenho de cada anúncio. Ajustei o preço de dois
                  carros parados e giraram na mesma semana.
                </blockquote>
                <figcaption>
                  <span className="lp-depo-av">RM</span>
                  <span className="lp-depo-who">
                    <strong>Rodrigo M.</strong>
                    <span>Lojista · Belo Horizonte/MG</span>
                  </span>
                </figcaption>
              </figure>
              <figure className="lp-depo">
                <blockquote>
                  A comparação com a FIPE em cada anúncio economiza meu tempo: bato o olho e já sei
                  se vale a conversa.
                </blockquote>
                <figcaption>
                  <span className="lp-depo-av">FS</span>
                  <span className="lp-depo-who">
                    <strong>Felipe S.</strong>
                    <span>Revendedor · Joinville/SC</span>
                  </span>
                </figcaption>
              </figure>
              <figure className="lp-depo">
                <blockquote>
                  Cadastrei a loja, verifiquei o CNPJ e os primeiros anúncios foram pro ar no mesmo
                  dia. Sem burocracia.
                </blockquote>
                <figcaption>
                  <span className="lp-depo-av">JT</span>
                  <span className="lp-depo-who">
                    <strong>Juliana T.</strong>
                    <span>Lojista · Goiânia/GO</span>
                  </span>
                </figcaption>
              </figure>
              <figure className="lp-depo">
                <blockquote>
                  Uso como fonte de estoque: filtro por região e faixa de preço e acompanho as
                  oportunidades que aparecem todo dia.
                </blockquote>
                <figcaption>
                  <span className="lp-depo-av">CE</span>
                  <span className="lp-depo-who">
                    <strong>Carlos E.</strong>
                    <span>Revendedor · Recife/PE</span>
                  </span>
                </figcaption>
              </figure>
            </div>
            <div className="lp-depo-set" aria-hidden="true">
              <figure className="lp-depo">
                <blockquote>
                  Anunciei o estoque na segunda e na quarta já tinha três leads pra responder. O
                  preço sugerido pela IA tirou o achismo da precificação.
                </blockquote>
                <figcaption>
                  <span className="lp-depo-av">MC</span>
                  <span className="lp-depo-who">
                    <strong>Marcos C.</strong>
                    <span>Lojista · São Paulo/SP</span>
                  </span>
                </figcaption>
              </figure>
              <figure className="lp-depo">
                <blockquote>
                  Garimpo pelo radar toda manhã. Já fechei dois carros abaixo da FIPE em outra
                  cidade e revendi com margem boa.
                </blockquote>
                <figcaption>
                  <span className="lp-depo-av">AP</span>
                  <span className="lp-depo-who">
                    <strong>Ana P.</strong>
                    <span>Revendedora · Curitiba/PR</span>
                  </span>
                </figcaption>
              </figure>
              <figure className="lp-depo">
                <blockquote>
                  O que mais me ganhou foi ver o desempenho de cada anúncio. Ajustei o preço de dois
                  carros parados e giraram na mesma semana.
                </blockquote>
                <figcaption>
                  <span className="lp-depo-av">RM</span>
                  <span className="lp-depo-who">
                    <strong>Rodrigo M.</strong>
                    <span>Lojista · Belo Horizonte/MG</span>
                  </span>
                </figcaption>
              </figure>
              <figure className="lp-depo">
                <blockquote>
                  A comparação com a FIPE em cada anúncio economiza meu tempo: bato o olho e já sei
                  se vale a conversa.
                </blockquote>
                <figcaption>
                  <span className="lp-depo-av">FS</span>
                  <span className="lp-depo-who">
                    <strong>Felipe S.</strong>
                    <span>Revendedor · Joinville/SC</span>
                  </span>
                </figcaption>
              </figure>
              <figure className="lp-depo">
                <blockquote>
                  Cadastrei a loja, verifiquei o CNPJ e os primeiros anúncios foram pro ar no mesmo
                  dia. Sem burocracia.
                </blockquote>
                <figcaption>
                  <span className="lp-depo-av">JT</span>
                  <span className="lp-depo-who">
                    <strong>Juliana T.</strong>
                    <span>Lojista · Goiânia/GO</span>
                  </span>
                </figcaption>
              </figure>
              <figure className="lp-depo">
                <blockquote>
                  Uso como fonte de estoque: filtro por região e faixa de preço e acompanho as
                  oportunidades que aparecem todo dia.
                </blockquote>
                <figcaption>
                  <span className="lp-depo-av">CE</span>
                  <span className="lp-depo-who">
                    <strong>Carlos E.</strong>
                    <span>Revendedor · Recife/PE</span>
                  </span>
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* ===== CTA FINAL (azul-escuro) ===== */}
      <section className="lp-cta">
        <div className="lp-wrap lp-anim lp-anim-up-scale">
          <h2>
            Comece a vender e garimpar <span className="hl">hoje</span>
          </h2>
          <p>
            Cadastre sua loja grátis e comece a girar seu estoque e abastecer com oportunidades.
          </p>
          <Link href="/cadastro" className="lp-btn lp-btn-orange lp-btn-lg">
            Cadastre sua loja
          </Link>
        </div>
      </section>

      {/* ===== AVISOS LEGAIS (azul profundo, cards) ===== */}
      <section className="lp-legal">
        <div className="lp-wrap">
          <div className="lp-legal-grid">
            <div className="lp-legal-card">
              <div className="lp-legal-ic warn">
                <i className="ti ti-alert-triangle" />
              </div>
              <h3>Importante</h3>
              <p>
                O RadarAuto destaca oportunidades abaixo da tabela FIPE, mas não garante quantidade
                mínima de veículos nessa condição nem percentual mínimo de desconto. Os preços e as
                condições dos anúncios são definidos pelas lojas e revendas anunciantes.
              </p>
            </div>
            <div className="lp-legal-card">
              <div className="lp-legal-ic info">
                <i className="ti ti-info-circle" />
              </div>
              <h3>Informação</h3>
              <p>
                Os planos do RadarAuto são assinaturas com renovação automática até o cancelamento,
                que pode ser feito a qualquer momento nas configurações da conta. Para mais
                informações, acesse os <a href="/termos">termos de uso</a>.
              </p>
            </div>
            <div className="lp-legal-card">
              <div className="lp-legal-ic warn">
                <i className="ti ti-shield-check" />
              </div>
              <h3>Transação direta</h3>
              <p>
                Os anúncios e as imagens exibidos são de responsabilidade das lojas que os publicam
                e podem mudar sem aviso prévio. O RadarAuto não intermedeia pagamentos: a negociação
                acontece diretamente entre comprador e loja. Confirme as condições antes de fechar
                negócio.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ===== FOOTER ===== */}
      <footer className="lp-footer">
        <div className="lp-wrap">
          <div className="lp-footer-grid">
            <div>
              <img src="/logo-white.svg" alt="RadarAuto" className="lp-footer-logo" />
              <p className="lp-footer-tag">
                A plataforma de carros pra lojistas e revendas: anuncie, receba leads e garimpe
                oportunidades, com transparência de preço vs FIPE.
              </p>
            </div>
            <div>
              <h3>Produto</h3>
              <ul>
                <li>
                  <a href="#como-funciona">Como funciona</a>
                </li>
                <li>
                  <a href="#comprar">Garimpar</a>
                </li>
                <li>
                  <a href="#vender">Vender</a>
                </li>
                <li>
                  <a href="#planos">Planos</a>
                </li>
              </ul>
            </div>
            <div>
              <h3>Conta</h3>
              <ul>
                <li>
                  <Link href="/cadastro">Criar conta</Link>
                </li>
                <li>
                  <Link href="/login">Entrar</Link>
                </li>
              </ul>
            </div>
            <div>
              <h3>RadarAuto</h3>
              <ul>
                <li>
                  <Link href="/sobre">Sobre</Link>
                </li>
                <li>
                  <Link href="/contato">Contato</Link>
                </li>
                <li>
                  <Link href="/privacidade">Privacidade</Link>
                </li>
                <li>
                  <Link href="/termos">Termos</Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="lp-footer-bottom">
            <p>© 2026 RadarAuto. Todos os direitos reservados.</p>
            <p>Feito no Brasil</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
