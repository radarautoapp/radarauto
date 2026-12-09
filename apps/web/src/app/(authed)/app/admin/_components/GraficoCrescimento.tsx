/**
 * GraficoCrescimento
 *
 * Propósito: as três linhas dos últimos 30 dias do Painel do admin — leads (vermelho, com a área
 *   embaixo), carros novos (preto) e lojas novas (verde) — na mesma escala, com as datas embaixo.
 * Contexto: Painel do admin (desenho "Admin · A · Torre de controle"), dados do AdminOverview.growth.
 * Performance: SVG puro (sem biblioteca de gráfico); a linha não engorda quando o SVG estica
 *   (vector-effect).
 * A11y: role="img" com o resumo dos 30 dias em texto.
 */
import type { AdminOverview } from "@radar/types";

const W = 600;
const H = 190;
const PAD = 6;

type Serie = "stores" | "vehicles" | "leads";

const dataCurta = (iso: string): string =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

export function GraficoCrescimento({ dados }: { dados: AdminOverview["growth"] }): JSX.Element {
  const max = Math.max(1, ...dados.flatMap((d) => [d.stores, d.vehicles, d.leads])) * 1.1;
  const passo = dados.length > 1 ? (W - PAD * 2) / (dados.length - 1) : 0;
  const y = (v: number): number => H - PAD - (v / max) * (H - PAD * 2);
  const pontos = (s: Serie): string =>
    dados.map((d, i) => `${(PAD + i * passo).toFixed(1)},${y(d[s]).toFixed(1)}`).join(" ");
  const area = `${PAD},${H - PAD} ${pontos("leads")} ${(PAD + (dados.length - 1) * passo).toFixed(1)},${H - PAD}`;
  const marcas =
    dados.length > 1
      ? [0, 0.25, 0.5, 0.75, 1].map((f) => dados[Math.round(f * (dados.length - 1))])
      : dados;
  const soma = (s: Serie): number => dados.reduce((t, d) => t + d[s], 0);
  const resumo = `Nos últimos ${dados.length} dias: ${soma("leads")} interessados, ${soma("vehicles")} carros novos e ${soma("stores")} lojas novas.`;

  return (
    <div className="ad-graf">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={resumo}>
        {[0.25, 0.5, 0.75].map((f) => (
          <line
            key={f}
            x1="0"
            x2={W}
            y1={H * f}
            y2={H * f}
            stroke="#EDEBE6"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        ))}
        {dados.length > 1 && <polygon points={area} fill="rgba(220,59,59,0.08)" />}
        {(
          [
            ["stores", "#5FB239", 2.5],
            ["vehicles", "#121212", 2.5],
            ["leads", "#DC3B3B", 3],
          ] as const
        ).map(([s, cor, largura]) => (
          <polyline
            key={s}
            points={pontos(s)}
            fill="none"
            stroke={cor}
            strokeWidth={largura}
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      <div className="ad-graf-datas" aria-hidden="true">
        {marcas.map((d, i) => (
          <span key={`${d?.date}-${i}`}>{d ? dataCurta(d.date) : ""}</span>
        ))}
      </div>
    </div>
  );
}

/** A legenda das três linhas (vai no título do cartão). */
export function LegendaCrescimento(): JSX.Element {
  return (
    <span className="ad-leg">
      <span>
        <i style={{ background: "#DC3B3B" }} />
        Interessados
      </span>
      <span>
        <i style={{ background: "#121212" }} />
        Carros
      </span>
      <span>
        <i style={{ background: "#5FB239" }} />
        Lojas
      </span>
    </span>
  );
}
