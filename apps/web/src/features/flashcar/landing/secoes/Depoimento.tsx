/**
 * Depoimento
 *
 * Propósito: Depoimento em palavra por palavra no vermelho.
 * Contexto: seção da landing da Flashcar (features/flashcar/landing), portada do quadro "Landing final" do canvas de design.
 * Regras importantes: só apresentação; textos e números de exemplo vêm do desenho aprovado (trocar pelos reais quando houver).
 * A11y: links e botões reais; imagens decorativas com alt vazio; animações somem com "reduzir movimento".
 */

export function Depoimento(): JSX.Element {
  return (
    <div className="an" data-an="depo">
      <section className="fc-depo-sectio1">
        <div className="lv-wrap lv-sec fc-depo-lv2">
          <div className="rv rv-up fc-depo-rv3">
            <h2 className="fc-depo-h24">Lojistas e revendedores aprovam</h2>
          </div>
          <svg
            className="qt-aspas rv"
            width="64"
            height="50"
            viewBox="0 0 28 22"
            aria-hidden="true"
          >
            <path
              d="M0 22V13C0 5.5 4 1 11 0l1 4c-4 1-6 3.5-6.4 7H11v11zm16 0V13c0-7.5 4-12 11-13l1 4c-4 1-6 3.5-6.4 7H27v11z"
              fill="#FCE61E"
            />
          </svg>
          <blockquote className="fc-depo-blockq5">
            <span className="qw rv fc-depo-qw6">Garimpo</span>{" "}
            <span className="qw rv fc-depo-qw7">pelo</span>{" "}
            <span className="qw rv fc-depo-qw8">radar</span>{" "}
            <span className="qw rv fc-depo-qw9">toda</span>{" "}
            <span className="qw rv fc-depo-qw10">manhã</span>{" "}
            <span className="qw rv fc-depo-qw11">e</span>{" "}
            <span className="qw rv fc-depo-qw12">já</span>{" "}
            <span className="qw rv fc-depo-qw13">revendi</span>{" "}
            <span className="fc-depo-span14">
              <span className="qw rv fc-depo-qw15">dois</span>{" "}
              <span className="qw rv fc-depo-qw16">carros</span>{" "}
              <span className="qw rv fc-depo-qw17">com</span>{" "}
              <span className="qw rv fc-depo-qw18">margem</span>{" "}
              <span className="qw rv fc-depo-qw19">boa.</span>
            </span>
          </blockquote>
          <div className="fc-depo-div20">
            <figcaption className="qt-pessoa rv rv-up fc-depo-qt21">
              <span className="fc-depo-span22">AP</span>
              <span className="fc-depo-span23">
                <span className="fc-depo-span24">Ana P.</span>
                <span className="fc-depo-span25">Revendedora · Curitiba/PR</span>
              </span>
            </figcaption>
            <span className="qt-selo rv fc-depo-qt26">
              <span className="fc-depo-span27">2 carros revendidos</span>
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
