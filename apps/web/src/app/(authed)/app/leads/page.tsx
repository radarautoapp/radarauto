/**
 * /app/leads — endereço antigo da tela de interessados (Visualizações).
 *
 * Desde 09/12/2026 a tela mora em /app/interessados (na tela, "lead" se chama "interessado"). Quem
 * abrir um link ou favorito antigo é levado pra lá.
 */
import { redirect } from "next/navigation";

export default function LeadsAntigoPage(): never {
  redirect("/app/interessados");
}
