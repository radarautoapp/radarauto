/**
 * Root Layout — Flashcar (antigo RadarAuto) Web
 *
 * Propósito: layout raiz do App Router. Aplica fontes, CSS globais e providers.
 * Estrutura: (public) pra rotas não-autenticadas, (authed) pra rotas com shell.
 */
import type { Metadata } from "next";

import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Flashcar — Garimpe. Compre abaixo da FIPE.",
  description:
    "Garimpe carros abaixo da tabela FIPE no Brasil todo, com laudo cautelar e lojas verificadas. Feito pra lojistas e revendedores.",
  openGraph: {
    title: "Flashcar — Garimpe. Compre abaixo da FIPE.",
    description:
      "Carros abaixo da tabela FIPE no Brasil todo, com laudo cautelar e lojas verificadas.",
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
