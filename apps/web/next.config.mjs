import { dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * A pasta do site dentro do domínio: flashcar.store/vendas (15/12/2026). Quem chega pelo endereço antigo
 * sem a pasta (links já enviados no WhatsApp, favoritos, e-mails) é levado pra dentro dela. No código, o que
 * é montado na mão usa lib/base.ts.
 */
const BASE = "/vendas";

/**
 * O sistema só abre em flashcar.store/vendas (17/12/2026, decisão do Matheus: "não quero acessar o site por
 * radarauto.app/vendas"). Quem chega pelo radarauto.app, com ou sem www (link antigo no WhatsApp, favorito,
 * convite), vai pro mesmo caminho lá. A API continua em api.radarauto.app, que é outro endereço.
 */
const SITE = "https://flashcar.store";
const PELO_RADARAUTO = [{ type: "host", value: "(?:www\\.)?radarauto\\.app" }];

/** Um desvio do radarauto.app pro mesmo caminho no flashcar.store. */
const desvioDoRadarauto = (source, destination) => ({
  source,
  has: PELO_RADARAUTO,
  destination: `${SITE}${destination}`,
  basePath: false,
  permanent: false,
});

/**
 * De onde vêm os arquivos pesados (scripts, estilos, fontes e fotos): direto da Vercel. O flashcar.store é um
 * WordPress em outra hospedagem, que só encaminha as páginas do /vendas pra cá; assim ela não carrega os
 * arquivos. Na prévia e no desenvolvimento fica vazio (mesmo endereço).
 */
const ARQUIVOS =
  process.env.ORIGEM_ARQUIVOS ??
  (process.env.VERCEL_ENV === "production" ? "https://radarauto-web.vercel.app" : "");

// Sem o endereço da API o site abriria chamando o computador de quem visita: falha aqui, com aviso, e não publica.
if (!process.env.NEXT_PUBLIC_API_URL) {
  throw new Error(
    "NEXT_PUBLIC_API_URL não definida: o endereço da API, sem /api/v1 (ver .env.example).",
  );
}

/**
 * Proteções que o navegador aplica (15/12/2026): ninguém mostra o sistema dentro de outro site (tela de senha por
 * cima), arquivo vale pelo tipo que diz ter e o endereço completo da página não vai pra outros sites. O index.php da
 * pasta /vendas repassa só os cabeçalhos da lista dele: cabeçalho novo aqui entra lá também.
 */
const PROTECOES = [
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'",
  },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: BASE,
  ...(ARQUIVOS ? { assetPrefix: `${ARQUIVOS}${BASE}` } : {}),
  async redirects() {
    return [
      // radarauto.app → flashcar.store/vendas, no mesmo caminho (sem repetir a pasta quando o link já tem /vendas).
      // Fica de fora só /vendas/versao: é por ela que uma aba aberta antes da troca descobre a versão nova e
      // recarrega (lib/useVersaoNova.ts), e ao recarregar cai no flashcar.store. Desviada, a pergunta ia pra outro
      // site, o navegador barrava e a aba antiga ficava no radarauto.app (17/12/2026).
      desvioDoRadarauto("/", BASE),
      desvioDoRadarauto(BASE, BASE),
      desvioDoRadarauto(`${BASE}/:primeiro((?!versao$)[^/]+)/:resto*`, `${BASE}/:primeiro/:resto*`),
      desvioDoRadarauto("/:primeiro((?!vendas(?:/|$))[^/]+)/:resto*", `${BASE}/:primeiro/:resto*`),
      { source: "/", destination: BASE, basePath: false, permanent: false },
      {
        source: "/:primeiro((?!(?:vendas|_next)(?:/|$))[^/]+)/:resto*",
        destination: `${BASE}/:primeiro/:resto*`,
        basePath: false,
        permanent: false,
      },
      // o login do administrador agora é o de todo mundo (15/12/2026): endereço salvo cai no login
      { source: "/admin/:resto*", destination: "/login", permanent: false },
    ];
  },
  async headers() {
    return [
      { source: "/:caminho*", headers: PROTECOES },
      // a página abre no flashcar.store e as fontes vêm da Vercel: sem isto o navegador não usa a fonte
      {
        source: "/_next/static/:arquivo*",
        headers: [{ key: "Access-Control-Allow-Origin", value: "*" }],
      },
    ];
  },
  poweredByHeader: false,
  reactStrictMode: true,
  eslint: { ignoreDuringBuilds: true },
  // a versão (commit) deste deploy, pro painel aberto saber quando há uma mais nova (lib/useVersaoNova.ts)
  env: {
    NEXT_PUBLIC_VERSAO: process.env.VERCEL_GIT_COMMIT_SHA ?? "local",
    NEXT_PUBLIC_BASE: BASE,
  },

  transpilePackages: ["@radar/ui", "@radar/types"],
  images: ARQUIVOS
    ? { path: `${ARQUIVOS}${BASE}/_next/image`, remotePatterns: [new URL(`${ARQUIVOS}${BASE}/**`)] }
    : { remotePatterns: [] },
};

export default nextConfig;
