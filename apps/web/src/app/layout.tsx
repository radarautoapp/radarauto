/**
 * Root Layout — RadarAuto Web
 *
 * Propósito: layout raiz do App Router. Aplica fontes, CSS globais e providers.
 * Estrutura: (public) pra rotas não-autenticadas, (authed) pra rotas com shell.
 */
import type { Metadata } from "next";

import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "RadarAuto — Carros abaixo da tabela FIPE",
  description:
    "O marketplace de carros abaixo da FIPE. Veículos de lojas e revendas verificadas de todo o Brasil, com inteligência de preço pra você comprar e vender melhor.",
  openGraph: {
    title: "RadarAuto — Carros abaixo da tabela FIPE",
    description:
      "Encontre seu próximo carro muito abaixo da tabela FIPE. Lojas verificadas, preço justo por IA e oportunidades em todo o Brasil.",
    type: "website",
    locale: "pt_BR",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="ra-root">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
