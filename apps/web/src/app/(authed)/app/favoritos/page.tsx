/**
 * Página Favoritos (painel)
 * Propósito: lugar dos carros salvos pelo lojista. A função ainda não existe no sistema, então a
 *   tela mostra o "em breve" do desenho aprovado e leva de volta pro Radar.
 * Contexto: rota /app/favoritos, item "Favoritos" do menu do painel.
 */
import { EmBreve } from "@/features/flashcar/painel/EmBreve";

export default function FavoritosPage(): JSX.Element {
  return (
    <EmBreve
      icone="heart"
      titulo="Seus carros salvos"
      texto="Isso abre em breve. Aqui vão ficar os carros que você salvar no Radar, pra comparar e voltar depois."
    />
  );
}
