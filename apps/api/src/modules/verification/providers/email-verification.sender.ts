/**
 * EmailVerificationSender
 *
 * Provider de verificação por email que envia DE VERDADE via EMAIL_SERVICE
 * (Resend em produção). Implementa VerificationProvider (Strategy) e monta o
 * template HTML do código OTP com a identidade visual do RadarAuto (a logo vem do endereço do site,
 * WEB_BASE_URL).
 *
 * Substitui o MockEmailProvider quando EMAIL_PROVIDER=resend.
 */
import { Inject, Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

import type { MotivoDoCodigo, VerificationProvider } from "./verification-provider.interface";

import { EMAIL_SERVICE, IEmailService } from "../../email/email.interface";
import { otpEmailTemplate } from "../templates/otp-email.template";

@Injectable()
export class EmailVerificationSender implements VerificationProvider {
  readonly channel = "email" as const;
  readonly name = "resend-email";
  private readonly logger = new Logger(EmailVerificationSender.name);

  constructor(
    @Inject(EMAIL_SERVICE) private readonly email: IEmailService,
    private readonly config: ConfigService,
  ) {}

  async send(target: string, code: string, motivo: MotivoDoCodigo = "cadastro"): Promise<void> {
    const site = this.config.get<string>("WEB_BASE_URL");
    const { subject, html, text } = otpEmailTemplate(code, motivo, site);
    await this.email.send({ to: target, subject, html, text });
    this.logger.log({ msg: "verification.email.sent", to: this.mask(target) });
  }

  private mask(email: string): string {
    const [user, domain] = email.split("@");
    if (!user || !domain) return email;
    if (user.length <= 2) return `${user[0] ?? ""}***@${domain}`;
    return `${user[0]}***${user[user.length - 1]}@${domain}`;
  }
}
