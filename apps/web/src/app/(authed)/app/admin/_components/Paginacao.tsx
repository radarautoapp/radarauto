/**
 * Paginacao
 *
 * Propósito: o rodapé das listas do admin (Carros, Lojistas, Revendedores): "21–40 de 128",
 *   Anterior e Próxima. Some quando tudo cabe numa página.
 * Contexto: embaixo da lista, com o useListaAdmin (a API manda de 20 em 20).
 * A11y: <nav> com rótulo; botões reais, desligados na primeira/última página; o número da página
 *   vai no aria-label.
 */
import type { PaginaInfo } from "@radar/types";

const fmt = (n: number): string => n.toLocaleString("pt-BR");

export function Paginacao({
  info,
  onIr,
  ocupado = false,
}: {
  info: PaginaInfo;
  onIr: (pagina: number) => void;
  ocupado?: boolean;
}): JSX.Element | null {
  if (info.totalPages <= 1) return null;
  const de = (info.page - 1) * info.pageSize + 1;
  const ate = Math.min(info.total, info.page * info.pageSize);
  return (
    <nav className="ad-paginas" aria-label={`Páginas — página ${info.page} de ${info.totalPages}`}>
      <button
        type="button"
        className="ad-pag-botao"
        disabled={ocupado || info.page <= 1}
        onClick={() => onIr(info.page - 1)}
      >
        ← Anterior
      </button>
      <span className="ad-pag-info">
        <strong>
          {fmt(de)}–{fmt(ate)}
        </strong>{" "}
        de {fmt(info.total)}
      </span>
      <button
        type="button"
        className="ad-pag-botao"
        disabled={ocupado || info.page >= info.totalPages}
        onClick={() => onIr(info.page + 1)}
      >
        Próxima →
      </button>
    </nav>
  );
}
