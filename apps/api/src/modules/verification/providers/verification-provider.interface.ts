/**
 * VerificationProvider
 *
 * Strategy Pattern. Cada implementação cuida de um canal (email ou phone)
 * e um meio de envio (mock, Twilio, Resend, etc).
 */
import type { VerificationChannel } from "@radar/types";

/** Pra que é o código: concluir o cadastro (o de sempre) ou criar uma senha nova (14/12/2026). */
export type MotivoDoCodigo = "cadastro" | "senha";

export interface VerificationProvider {
  readonly channel: VerificationChannel;
  readonly name: string;
  send(target: string, code: string, motivo?: MotivoDoCodigo): Promise<void>;
}
