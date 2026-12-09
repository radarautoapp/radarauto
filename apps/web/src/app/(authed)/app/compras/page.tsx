/**
 * Página Compras (painel)
 * Propósito: histórico das compras do lojista e a economia abaixo da FIPE. A função ainda não
 *   existe no sistema, então a tela mostra o "em breve" do desenho aprovado.
 * Contexto: rota /app/compras, item "Compras" do menu do painel.
 */
import { EmBreve } from "@/features/flashcar/painel/EmBreve";

export default function ComprasPage(): JSX.Element {
  return (
    <EmBreve
      icone="money"
      titulo="Suas compras"
      texto="Isso abre em breve. Aqui vão ficar os carros que você comprou e quanto economizou abaixo da FIPE."
    />
  );
}
