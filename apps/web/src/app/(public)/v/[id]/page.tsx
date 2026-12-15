/**
 * /v/[id] — link público de um carro (o que vai no "Compartilhar" do anúncio).
 *
 * Serve dois propósitos:
 * 1. Robôs (WhatsApp etc.) leem as tags Open Graph geradas no servidor (generateMetadata) e mostram
 *    um cartão com a foto e os dados do carro — agora assinado "Flashcar".
 * 2. Pessoas: quem já entrou vai direto pro anúncio (/app/catalogo/[id], onde o login e o paywall
 *    agem); quem não entrou vê o login com o carro na vitrine e volta pro carro depois de entrar
 *    (LinkDoCarro, desenho "Link do carro · C · Login com o carro").
 * O conteúdo do anúncio NUNCA fica público aqui: só os dados da prévia (os mesmos do cartão).
 */
import type { Metadata } from "next";
import { cache } from "react";

import type { CarroDoLink } from "@/features/flashcar/components/CarroNaVitrine";

import { LinkDoCarro } from "./LinkDoCarro";

export const dynamic = "force-dynamic";

type Preview = {
  id: string;
  brand: string;
  model: string;
  year: number;
  km: number;
  transm: string;
  fuel: string;
  price: number;
  fipe: number;
  city: string;
  state: string;
  coverPhoto: string | null;
};

/** "sumiu" = a API disse que o carro não está mais no ar; null = não deu pra saber (o link abre sem a prévia). */
type Resposta = Preview | "sumiu" | null;

/** Uma busca por pedido (o cache junta a do generateMetadata com a da página). */
const fetchPreview = cache(async (id: string): Promise<Resposta> => {
  const api = process.env.NEXT_PUBLIC_API_URL;
  if (!api) {
    // Sem a variável o link ainda abre (login e anúncio), só sem a prévia do carro: avisa no log.
    console.warn("[/v] NEXT_PUBLIC_API_URL não definida: o link do carro abre sem a prévia.");
    return null;
  }
  try {
    const res = await fetch(`${api}/api/v1/catalog/${encodeURIComponent(id)}/preview`, {
      cache: "no-store",
    });
    if (res.status === 404) return "sumiu";
    if (!res.ok) return null;
    return (await res.json()) as Preview;
  } catch {
    return null;
  }
});

// com os centavos (",00"), igual à mensagem do WhatsApp (15/12/2026): é o título da prévia do link
const brl = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const num = (n: number) => n.toLocaleString("pt-BR");

/** Só os dados públicos da prévia, no formato do card do Radar. */
function carroDoLink(p: Preview): CarroDoLink {
  return {
    nome: `${p.brand} ${p.model}`,
    ano: p.year,
    km: p.km,
    cidade: `${p.city} - ${p.state}`,
    precoCents: p.price,
    fipeCents: p.fipe,
    foto: p.coverPhoto,
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const p = await fetchPreview(id);

  if (!p || p === "sumiu") {
    return {
      title: "Flashcar — Garimpe. Compre abaixo da FIPE.",
      description:
        "Carros abaixo da tabela FIPE no Brasil todo, com laudo cautelar e lojas verificadas.",
    };
  }

  const desconto = p.fipe > p.price ? Math.round((1 - p.price / p.fipe) * 100) : 0;
  const titulo = `${p.brand} ${p.model} ${p.year} — R$ ${brl(p.price)}`;
  const desc =
    `${num(p.km)} km · ${p.transm} · ${p.fuel} · ${p.city}/${p.state}` +
    (desconto > 0 ? ` · ${desconto}% abaixo da FIPE` : "");

  return {
    title: titulo,
    description: desc,
    openGraph: {
      title: titulo,
      description: desc,
      type: "website",
      locale: "pt_BR",
      siteName: "Flashcar",
      images: p.coverPhoto ? [{ url: p.coverPhoto, width: 1200, height: 630, alt: titulo }] : [],
    },
    twitter: {
      card: "summary_large_image",
      title: titulo,
      description: desc,
      images: p.coverPhoto ? [p.coverPhoto] : [],
    },
  };
}

export default async function PublicVehiclePreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const p = await fetchPreview(id);
  return (
    <LinkDoCarro
      id={id}
      carro={p && p !== "sumiu" ? carroDoLink(p) : null}
      saiuDoAr={p === "sumiu"}
    />
  );
}
