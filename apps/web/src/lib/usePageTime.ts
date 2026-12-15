/**
 * usePageTime
 *
 * Mede o tempo que o usuário passa com a página VISÍVEL (pausa ao trocar de
 * aba/minimizar) e envia a cada saída (trocar de aba, bloquear o celular, sair da página) só o que ainda não foi;
 * a API soma. Antes só a primeira saída contava: quem bloqueava o celular e voltava pra ler o anúncio por 4 minutos
 * ficava com os 10 segundos do começo, e a loja via um interessado "Frio" (15/12/2026).
 *
 * Usado pelo engine de leads para o sinal de engajamento (tempo na tela).
 *
 * @param vehicleId  id do veículo sendo visto (null = não mede)
 * @param onFlush    callback que recebe o total de segundos para enviar
 */
import { useEffect, useRef } from "react";

export function usePageTime(
  vehicleId: string | null | undefined,
  onFlush: (vehicleId: string, seconds: number) => void,
): void {
  // Refs evitam re-render e mantêm valor entre os listeners.
  const accumulatedMs = useRef(0);
  const segmentStart = useRef<number | null>(null);

  useEffect(() => {
    if (!vehicleId) return;

    accumulatedMs.current = 0;
    segmentStart.current = document.visibilityState === "visible" ? Date.now() : null;

    // Fecha o segmento atual (visível) somando ao acumulador.
    const closeSegment = (): void => {
      if (segmentStart.current !== null) {
        accumulatedMs.current += Date.now() - segmentStart.current;
        segmentStart.current = null;
      }
    };

    const onVisibility = (): void => {
      if (document.visibilityState === "visible") {
        segmentStart.current = Date.now();
      } else {
        flush();
      }
    };

    // Envia o que juntou desde o último envio (segundos inteiros; menos de 2 s espera a próxima saída).
    const flush = (): void => {
      closeSegment();
      const seconds = Math.round(accumulatedMs.current / 1000);
      if (seconds < 2) return;
      accumulatedMs.current = 0;
      onFlush(vehicleId, seconds);
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
      // Saiu da página (navegou para outra rota): envia o total.
      flush();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vehicleId]);
}
