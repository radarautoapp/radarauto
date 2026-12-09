/**
 * /app/compras — saiu do menu em 09/12/2026 (pedido dele: "a aba compras pode remover").
 * A tela era só o "em breve"; quem abrir um link antigo volta pro Radar.
 */
import { redirect } from "next/navigation";

export default function ComprasPage(): never {
  redirect("/app/catalogo");
}
