/**
 * ResendEmailProvider
 *
 * Provider de produção. Usa o SDK oficial do Resend (resend.com).
 *
 * Env vars necessárias:
 *   RESEND_API_KEY=re_xxx
 *   EMAIL_FROM="Flashcar <noreply@seu-dominio.com>"
 *
 * O nome de quem manda é sempre Flashcar; do EMAIL_FROM vale só o endereço. Sem ele (ou sem a chave) o envio falha com
 * aviso: antes saía de um endereço de teste do Resend, que só entrega pro dono da conta (15/12/2026).
 */
import { Injectable, InternalServerErrorException, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Resend } from "resend";

import { emailSemDono } from "../../../common/logging/log-sem-segredo";
import { IEmailService, SendEmailOptions } from "../email.interface";

/** "Qualquer Nome <a@b.com>" ou "a@b.com" → "Flashcar <a@b.com>". */
export function remetenteFlashcar(emailFrom?: string): string | null {
  const endereco = emailFrom?.match(/<([^>]+)>/)?.[1] ?? emailFrom?.trim();
  return endereco ? `Flashcar <${endereco}>` : null;
}

@Injectable()
export class ResendEmailProvider implements IEmailService {
  private readonly logger = new Logger(ResendEmailProvider.name);
  private readonly client: Resend;
  private readonly defaultFrom: string | null;

  constructor(private readonly config: ConfigService) {
    // Lazy: nao explode no boot se EMAIL_PROVIDER=mock e RESEND_API_KEY faltar.
    // Valida apenas quando send() for chamado.
    const apiKey = this.config.get<string>("RESEND_API_KEY");
    this.client = apiKey ? new Resend(apiKey) : (null as unknown as Resend);
    this.defaultFrom = remetenteFlashcar(this.config.get<string>("EMAIL_FROM"));
  }

  async send(opts: SendEmailOptions): Promise<void> {
    const from = opts.from ?? this.defaultFrom;
    if (!this.client || !from) {
      this.logger.error("E-mail sem configuração: faltam RESEND_API_KEY ou EMAIL_FROM.");
      throw new InternalServerErrorException({
        code: "EMAIL_NOT_CONFIGURED",
        message: "O envio de e-mail não está configurado na API.",
      });
    }
    const { data, error } = await this.client.emails.send({
      from,
      to: opts.to,
      subject: opts.subject,
      html: opts.html,
      text: opts.text,
    });

    if (error) {
      this.logger.error({
        msg: "email.resend.failed",
        to: emailSemDono(opts.to),
        subject: opts.subject,
        error: error.message,
      });
      throw new InternalServerErrorException({
        code: "EMAIL_SEND_FAILED",
        message: "Falha ao enviar email. Tente novamente em instantes.",
      });
    }

    this.logger.log({
      msg: "email.resend.sent",
      to: emailSemDono(opts.to),
      subject: opts.subject,
      messageId: data?.id,
    });
  }
}
