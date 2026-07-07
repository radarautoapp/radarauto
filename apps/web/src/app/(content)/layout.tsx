/**
 * ContentLayout
 *
 * Propósito: moldura compartilhada das páginas de conteúdo (Sobre, Contato,
 *   Termos de Uso, Política de Privacidade) — header azul com logo + link de
 *   volta ao site, e footer azul com navegação.
 * Contexto: layout do route group (content); cada page.tsx renderiza só o miolo.
 * A11y: <a>/<Link> reais pra navegação, alvos de toque com padding, contraste
 *   branco/azul-claro sobre o azul da marca.
 */
import Link from "next/link";

export default function ContentLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="content-page">
      <header className="content-header">
        <div className="content-wrap">
          <Link href="/" className="content-logo" aria-label="RadarAuto — página inicial">
            <img src="/logo-white.svg" alt="RadarAuto" />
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
          <p>&copy; 2026 RadarAuto. Todos os direitos reservados.</p>
          <nav aria-label="Rodapé">
            <Link href="/sobre">Sobre</Link>
            <Link href="/contato">Contato</Link>
            <Link href="/privacidade">Privacidade</Link>
            <Link href="/termos">Termos</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
