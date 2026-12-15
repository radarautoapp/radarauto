import { dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: { ignoreDuringBuilds: true },
  // a versão (commit) deste deploy, pro painel aberto saber quando há uma mais nova (lib/useVersaoNova.ts)
  env: { NEXT_PUBLIC_VERSAO: process.env.VERCEL_GIT_COMMIT_SHA ?? "local" },

  transpilePackages: ["@radar/ui", "@radar/types"],
  images: {
    remotePatterns: [],
  },
};

export default nextConfig;
