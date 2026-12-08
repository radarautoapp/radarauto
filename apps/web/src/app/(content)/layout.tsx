/**
 * ContentLayout
 *
 * Propósito: moldura compartilhada das páginas de conteúdo (Sobre, Contato, Termos de Uso,
 *   Política de Privacidade, Créditos das fotos) — header vermelho da Flashcar com a logo + link de volta ao site,
 *   e footer preto com navegação (mesmas cores e fonte da landing).
 * Contexto: layout do route group (content); cada page.tsx renderiza só o miolo.
 * A11y: <a>/<Link> reais pra navegação, alvos de toque com padding, texto branco sobre o
 *   vermelho e o preto.
 */
import Image from "next/image";
import Link from "next/link";

import imgLogo from "@/features/flashcar/assets/logo.png";
import { openSans } from "@/features/flashcar/fonte";

export default function ContentLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className={`content-page ${openSans.variable}`}>
      <header className="content-header">
        <div className="content-wrap">
          <Link href="/" className="content-logo" aria-label="Flashcar — página inicial">
            <Image src={imgLogo} alt="Flashcar" priority />
          </Link>
          <Link href="/" className="content-back">
            &larr; Voltar ao site
          </Link>
        </div>
      </header>

      <main className="content-main">
        <div className="content-wrap content-prose">{children}</div>
      </main>

      <footer className="content-footer">
        <div className="content-wrap">
          <p>&copy; 2026 Flashcar. Todos os direitos reservados.</p>
          <nav aria-label="Rodapé">
            <Link href="/sobre">Sobre</Link>
            <Link href="/contato">Contato</Link>
            <Link href="/privacidade">Privacidade</Link>
            <Link href="/termos">Termos</Link>
            <Link href="/creditos">Créditos</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
