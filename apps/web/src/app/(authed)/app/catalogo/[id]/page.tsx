/**
 * /app/catalogo/[id] — Página do carro.
 *
 * Desenho aprovado no canvas: "Página do carro · A + C refinado". No topo, a foto grande com a
 * ficha branca por cima e as miniaturas (GaleriaCarro) e, ao lado, o cartão preto com preço,
 * WhatsApp e a loja (CartaoFechar). Abaixo: ficha técnica, opcionais + números do anúncio,
 * observações e outras oportunidades (card A do Radar). No celular, preço + WhatsApp ficam numa
 * barra presa embaixo. A página desenha o próprio topo (o layout pede semCabecalho).
 *
 * A lógica é a de antes: registra a visita e o tempo de tela (engine de leads), o clique no
 * WhatsApp vira lead, compartilhar abre o menu do celular ou copia a mensagem. Paywall: galeria
 * limitada, vendedor e números são premium (o backend não manda esses dados para FREE).
 */
"use client";

export const dynamic = "force-dynamic";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import type { CatalogItem, SimilarVehicle, VehicleDetail } from "@radar/types";

import { BotaoAvisos } from "@/features/flashcar/painel/BotaoAvisos";
import { IconeDuo, type NomeIcone } from "@/features/flashcar/painel/IconeDuo";
import { Vazio } from "@/features/flashcar/painel/Vazio";
import { toFriendlyError } from "@/lib/error-messages";
import { leadsApi } from "@/lib/leads-api";
import { usePageTime } from "@/lib/usePageTime";
import { useAuthStore } from "@/stores/auth.store";

import { CatalogCard } from "../_components/CatalogCard";
import { catalogApi } from "../_lib/catalog-api";
import { BotaoContato, CartaoFechar } from "./_components/CartaoFechar";
import { GaleriaCarro } from "./_components/GaleriaCarro";
import { JanelaEntrega } from "../_components/JanelaEntrega";
import "./carro.css";

const brl = (cents: number) => (cents / 100).toLocaleString("pt-BR", { maximumFractionDigits: 0 });
const num = (n: number) => n.toLocaleString("pt-BR");

/**
 * Monta a mensagem pre-definida de contato (WhatsApp), enviada pelo interessado
 * ao lojista. Inclui os dados principais do veiculo + link do anuncio.
 */
function buildContactMessage(v: VehicleDetail, withInterest = true): string {
  const L = "━".repeat(12);
  const desconto = v.fipe > v.price ? Math.round((1 - v.price / v.fipe) * 100) : 0;
  const linhas = [
    `🚗 *${v.storeName || "Flashcar"}*`,
    L,
    `*${v.brand} ${v.model} ${v.year}*`,
    L,
    `📍 ${v.city}/${v.state}`,
    `⚙️ ${v.transm} · ${v.fuel}`,
    `🛣️ ${num(v.km)} km`,
  ];
  if (v.optionals.length > 0) {
    const top = v.optionals.slice(0, 8).join(" · ");
    const extra = v.optionals.length > 8 ? ` +${v.optionals.length - 8}` : "";
    linhas.push(`✨ ${top}${extra}`);
  }
  if (v.fipe > 0) {
    linhas.push(L, `💰 FIPE: R$ ${brl(v.fipe)}`);
    linhas.push(
      desconto > 0
        ? `✅ *Por: R$ ${brl(v.price)}* (-${desconto}%)`
        : `✅ *Por: R$ ${brl(v.price)}*`,
    );
  } else {
    linhas.push(L, `✅ *R$ ${brl(v.price)}*`);
  }
  if (v.obs && v.obs.trim().length > 0) {
    linhas.push(L, `📝 ${v.obs.trim()}`);
  }
  linhas.push(L);
  if (withInterest) {
    linhas.push("Tenho interesse neste veículo! Ainda está disponível?", "");
  }
  linhas.push(`🔗 https://www.radarauto.app/v/${v.id}`);
  return linhas.join("\n");
}

/** O parecido vira um item do Radar pra usar o mesmo card A (os campos que faltam ficam neutros). */
function comoItem(s: SimilarVehicle): CatalogItem {
  return {
    ...s,
    fuel: "",
    color: "",
    colorHex: null,
    category: "",
    delivery: false,
    photoCount: 0,
    rankingScore: 0,
    views: 0,
    storeId: "",
    storeName: "",
  };
}

function Tile({
  icone,
  rotulo,
  valor,
  cor,
}: {
  icone: NomeIcone | null;
  rotulo: string;
  valor: string;
  cor?: string;
}) {
  return (
    <span className="cv-tile">
      {icone ? (
        <IconeDuo nome={icone} tamanho={24} />
      ) : (
        <span className="cv-cor" style={{ background: cor || "#bdb8ae" }} aria-hidden="true" />
      )}
      <span className="cv-tile-txt">
        <span>{rotulo}</span>
        <strong>{valor}</strong>
      </span>
    </span>
  );
}

export default function VehicleDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params?.id;
  // Só o comprador (revendedor) vira interessado. O dono da loja também abre esta página pra ver o
  // próprio anúncio como o comprador vê (10/12/2026): isso não conta visita nem interessado.
  const papel = useAuthStore((st) => st.user?.role);
  const comprador = papel === "revendedor";

  // Registra a visita ao anúncio (engine de leads, best-effort).
  useEffect(() => {
    if (id && comprador) void leadsApi.view(id);
  }, [id, comprador]);

  // Mede o tempo de tela (só com aba visível) e envia ao sair.
  usePageTime(comprador ? id : null, (vehicleId, seconds) => leadsApi.time(vehicleId, seconds));

  const [v, setV] = useState<VehicleDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [photoIndex, setPhotoIndex] = useState(0);
  // os freteiros da loja ("Entrega disponível", 10/12/2026)
  const [entregaAberta, setEntregaAberta] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await catalogApi.detail(id);
      setV(res.vehicle);
      setPhotoIndex(0);
    } catch (err) {
      setError(toFriendlyError(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const goPlans = useCallback(() => router.push("/app/planos"), [router]);

  // Avisos curtos (o que ainda não existe e o "copiado")
  const [aviso, setAviso] = useState<string | null>(null);
  const avisoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const avisar = useCallback((texto: string) => {
    setAviso(texto);
    if (avisoTimer.current) clearTimeout(avisoTimer.current);
    avisoTimer.current = setTimeout(() => setAviso(null), 2600);
  }, []);
  useEffect(
    () => () => {
      if (avisoTimer.current) clearTimeout(avisoTimer.current);
    },
    [],
  );

  const handleShare = useCallback(async () => {
    if (!v) return;
    const msg = buildContactMessage(v, false);
    // Celular: menu de compartilhamento nativo. Desktop: copia (lojista no web
    // cola direto no WhatsApp web).
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ text: msg });
        return;
      } catch {
        // usuario cancelou ou share falhou -> cai pro copiar
      }
    }
    try {
      await navigator.clipboard.writeText(msg);
      avisar("Anúncio copiado. É só colar no WhatsApp.");
    } catch {
      // ambiente sem clipboard: ignora silenciosamente
    }
  }, [v, avisar]);

  if (loading) {
    return (
      <div className="cv" aria-busy="true">
        <div className="cv-barra">
          <span className="cv-esq cv-esq-voltar" />
        </div>
        <div className="cv-topo">
          <span className="cv-esq cv-esq-foto" />
          <span className="cv-esq cv-esq-cartao" />
        </div>
      </div>
    );
  }

  if (error || !v) {
    return (
      <div className="cv">
        <Vazio
          icone="car"
          titulo="Esse carro não está mais disponível"
          acao={
            papel === "lojista" || papel === "gestor"
              ? { rotulo: "Voltar aos seus veículos", icone: "voltar", href: "/app/meus-veiculos" }
              : { rotulo: "Voltar ao Radar", icone: "voltar", href: "/app/catalogo" }
          }
        />
      </div>
    );
  }

  const linkWhatsApp =
    v.premium && v.seller?.whatsapp
      ? // api.whatsapp.com direto: o wa.me redireciona pra lá e no caminho os emojis viram losango com interrogação (09/12/2026)
        `https://api.whatsapp.com/send?phone=${v.seller.whatsapp.replace(/\D/g, "")}&text=${encodeURIComponent(buildContactMessage(v))}`
      : null;
  const contato = {
    v,
    linkWhatsApp,
    onWhatsApp: () => {
      if (comprador) void leadsApi.contact(v.id, "whatsapp");
    },
    onUpgrade: goPlans,
  };
  const economia = v.fipe > v.price ? v.fipe - v.price : 0;
  const fichaToda: { icone: NomeIcone | null; rotulo: string; valor: string; cor?: string }[] = [
    { icone: "calendar", rotulo: "Ano", valor: `${v.year}/${v.yearModel}` },
    { icone: "gauge", rotulo: "Km", valor: `${num(v.km)} km` },
    { icone: "fuel", rotulo: "Combustível", valor: v.fuel || "—" },
    { icone: "cambio", rotulo: "Câmbio", valor: v.transm || "—" },
    { icone: null, rotulo: "Cor", valor: v.color || "—", cor: v.colorHex ?? undefined },
    { icone: "car", rotulo: "Categoria", valor: v.category },
    { icone: "pin", rotulo: "Local", valor: `${v.city} (${v.state})` },
    { icone: "tag", rotulo: "Final da placa", valor: v.plate || "—" },
    // ficha (12/12/2026): só aparecem quando a loja marcou / preencheu
    ...(v.singleOwner ? [{ icone: "user" as const, rotulo: "Único dono", valor: "Sim" }] : []),
    ...(v.dealerServiceKm != null
      ? [
          {
            icone: "shield" as const,
            rotulo: "Revisado na concessionária até",
            valor: `${num(v.dealerServiceKm)} km`,
          },
        ]
      : []),
  ];
  // carro sem categoria (o cadastro não pergunta mais desde 10/12/2026): o campo some, em vez de "—"
  const ficha = fichaToda.filter((f) => f.rotulo !== "Categoria" || !!f.valor);

  return (
    <div className="cv">
      <div className="cv-barra">
        <Link href={v.souDono ? "/app/meus-veiculos" : "/app/catalogo"} className="cv-voltar">
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M19 12H5M11 6l-6 6 6 6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {v.souDono ? "Meus veículos" : "Radar"}
        </Link>
        <span className="cv-barra-fim">
          <button
            type="button"
            className="cv-redondo"
            onClick={() => void handleShare()}
            aria-label="Compartilhar anúncio"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M12 3v12M7.5 7.5L12 3l4.5 4.5"
                fill="none"
                stroke="#B32424"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M5 12.5v6A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5v-6"
                fill="none"
                stroke="#F3A9A6"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>
          </button>
          {!v.souDono && (
            <button
              type="button"
              className="cv-redondo"
              onClick={() => avisar("Favoritos abre em breve.")}
              aria-label={`Favoritar ${v.brand} ${v.model}`}
            >
              <IconeDuo nome="heart" tamanho={22} />
            </button>
          )}
          <BotaoAvisos className="pn-so-computador" />
        </span>
      </div>

      <JanelaEntrega
        fretes={v.fretes ?? []}
        loja={v.storeName}
        carro={`${v.brand} ${v.model} ${v.year}`}
        aberta={entregaAberta}
        onFechar={() => setEntregaAberta(false)}
      />

      {v.souDono && (
        <p className="cv-dono">
          <IconeDuo nome="eye" tamanho={18} tom="preto" />
          <span>
            Assim o comprador vê o seu anúncio
            {v.status !== "ACTIVE" ? " (ele não está no ar agora)" : ""}
          </span>
          <Link href={`/app/cadastrar-veiculo?id=${v.id}`} className="cv-dono-editar">
            Editar
          </Link>
        </p>
      )}

      <div className="cv-topo">
        <GaleriaCarro v={v} i={photoIndex} setI={setPhotoIndex} onUpgrade={goPlans}>
          <div className="cv-ficha-foto">
            <h1 className="pn-h1">
              {v.brand} {v.model}
            </h1>
            <span>
              {[v.version, String(v.year), `${num(v.km)} km`, `${v.city} (${v.state})`]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </div>
        </GaleriaCarro>
        <CartaoFechar
          onEntrega={() => setEntregaAberta(true)}
          {...contato}
          onCarrosDaLoja={() => router.push(`/app/catalogo/loja/${v.storeId}`)}
        />
      </div>

      <section className="cv-bloco" aria-label="Ficha técnica">
        <h2 className="pn-h2">Ficha técnica</h2>
        <div className="cv-ficha">
          {ficha.map((f) => (
            <Tile key={f.rotulo} {...f} />
          ))}
        </div>
      </section>

      {/* os gastos que a loja anotou na Avaliação do cadastro (10/12/2026); a ordem é dele (11/12/2026):
          Avaliação → Opcionais → Observações */}
      {v.expensesNote && (
        <section className="cv-bloco" aria-label="Avaliação">
          <h2 className="pn-h2">Avaliação</h2>
          <p className="cv-obs">{v.expensesNote}</p>
        </section>
      )}

      <div className={`cv-meio${v.optionals.length === 0 ? " so-numeros" : ""}`}>
        {v.optionals.length > 0 && (
          <section className="cv-bloco" aria-label="Opcionais">
            <h2 className="pn-h2">Opcionais</h2>
            <div className="cv-opcionais">
              {v.optionals.map((o) => (
                <span key={o} className="cv-opcional">
                  <IconeDuo nome="check" tamanho={16} tom="amarelo" />
                  {o}
                </span>
              ))}
            </div>
          </section>
        )}
        <section className="cv-numeros" aria-label="Números do anúncio">
          {v.premium && v.insights ? (
            <>
              <span className="cv-numero">
                <span>
                  <IconeDuo nome="eye" tamanho={18} tom="vermelho" />
                  Visualizações
                </span>
                <strong>{num(v.insights.views)}</strong>
              </span>
              <span className="cv-numero">
                <span>
                  <IconeDuo nome="radar" tamanho={18} tom="vermelho" />
                  Radar Score
                </span>
                <strong>{Math.round(v.insights.rankingScore)}</strong>
              </span>
            </>
          ) : (
            <span className="cv-numeros-tranca">
              <IconeDuo nome="cadeado" tamanho={24} tom="vermelho" />
              <span>
                <strong>Números do anúncio</strong>
                Visualizações e Radar Score ficam no Premium.
              </span>
              <button type="button" onClick={goPlans}>
                Desbloquear
              </button>
            </span>
          )}
        </section>
      </div>

      {v.obs && (
        <section className="cv-bloco" aria-label="Observações">
          <h2 className="pn-h2">Observações</h2>
          <p className="cv-obs">{v.obs}</p>
        </section>
      )}

      {v.similar.length > 0 && (
        <>
          <div className="cv-secao">
            <h2 className="pn-h2">Outras oportunidades</h2>
            <span className="cv-chip">
              {v.similar.length} {v.similar.length === 1 ? "parecido" : "parecidos"}
            </span>
          </div>
          <div className="rd-grade cv-parecidos">
            {v.similar.map((s, idx) => (
              <CatalogCard key={s.id || `trancado-${idx}`} v={comoItem(s)} />
            ))}
          </div>
        </>
      )}

      {/* celular: preço + contato sempre à mão */}
      <div className="cv-barra-fixa">
        <span className="cv-barra-fixa-preco">
          <strong>R$ {brl(v.price)}</strong>
          {economia > 0 && <span>R$ {brl(economia)} abaixo da FIPE</span>}
        </span>
        <BotaoContato {...contato} curto />
      </div>

      {aviso && (
        <div className="rd-toast cv-aviso" role="status">
          {aviso}
        </div>
      )}
    </div>
  );
}
