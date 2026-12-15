/**
 * VerificationService
 *
 * Serviço genérico de verificação por código.
 * Funciona pra ambos os canais (email e phone) — o caller especifica o channel.
 *
 * Segurança:
 *   - Código 6 dígitos numéricos via crypto.randomInt
 *   - Hash argon2id antes de persistir (NUNCA em texto puro — Regra 29)
 *   - Cooldown 60s entre envios pro mesmo target+channel (com trava no banco: vale com pedidos simultâneos)
 *   - Cap diário por target+channel: 5 códigos do mesmo IP e 15 no total; envio que falhou não conta
 *   - Max 5 tentativas por código (depois invalida), contadas no banco antes de conferir
 *   - Expira em 10 minutos
 *   - Pré-check de email único antes de gastar email (UX rápida + economia) — só no cadastro
 *   - "Esqueceu a senha?" (14/12/2026): sendPasswordResetCode / confirmPasswordResetCode usam o mesmo
 *     código (mesmos limites), sem exigir e-mail livre e sem emitir o token de cadastro; quem confere se a
 *     conta existe e emite o comprovante da senha nova é o AuthService
 *
 * Token de prova:
 *   - JWT assinado com JWT_SECRET
 *   - TTL 30 minutos
 *   - jti único, marcado como usado após consumo no register
 *   - Claims: { purpose: "email_verification" | "phone_verification", target, jti }
 */
import {
  Inject,
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Prisma, VerificationChannel } from "@prisma/client";
import * as argon2 from "argon2";
import { randomInt, randomUUID } from "crypto";

import { travar } from "../../common/trava";
import { PrismaService } from "../../prisma/prisma.service";
import { EMAIL_VERIFICATION_SENDER } from "./providers/email-verification.token";
import { MockSmsProvider } from "./providers/mock-sms.provider";
import { MotivoDoCodigo, VerificationProvider } from "./providers/verification-provider.interface";

interface SendResult {
  expiresAt: Date;
  cooldownSeconds: number;
  attemptsRemaining: number;
}

interface ConfirmResult {
  verificationToken: string;
  expiresAt: Date;
}

interface VerificationTokenPayload {
  purpose: "email_verification" | "phone_verification";
  target: string;
  jti: string;
}

@Injectable()
export class VerificationService {
  private readonly codeTtlMs = 10 * 60 * 1000;
  private readonly cooldownMs = 60 * 1000;
  /** Códigos por dia pro mesmo destino vindos do mesmo IP… */
  private readonly maxPerDay = 5;
  /** …e somando todo mundo: sem isto, cinco pedidos de um estranho travavam a troca de senha da pessoa por 24 h. */
  private readonly maxPerDayGeral = 15;
  private readonly maxAttempts = 5;
  private readonly tokenTtlSeconds = 30 * 60;
  private readonly usedJtis = new Set<string>();

  private lastCodeByTarget = new Map<string, { code: string; expiresAt: Date }>();

  private readonly providers: Record<VerificationChannel, VerificationProvider>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    smsProvider: MockSmsProvider,
    @Inject(EMAIL_VERIFICATION_SENDER) emailProvider: VerificationProvider,
  ) {
    this.providers = {
      phone: smsProvider,
      email: emailProvider,
    };
  }

  async send(
    channel: VerificationChannel,
    rawTarget: string,
    ipAddress?: string,
  ): Promise<SendResult> {
    const target = this.normalize(channel, rawTarget);
    this.assertValidTarget(channel, target);

    if (channel === "email") {
      await this.assertEmailAvailable(target);
    }

    return this.emitir(channel, target, ipAddress, "cadastro");
  }

  /** Código pra criar uma senha nova: o e-mail é de uma conta (o AuthService já conferiu). */
  async sendPasswordResetCode(rawEmail: string, ipAddress?: string): Promise<SendResult> {
    const target = this.normalize("email", rawEmail);
    this.assertValidTarget("email", target);
    return this.emitir("email", target, ipAddress, "senha");
  }

  /** Confere o código da senha nova (mesmas regras do cadastro), sem emitir o token de cadastro. */
  async confirmPasswordResetCode(rawEmail: string, code: string): Promise<void> {
    const target = this.normalize("email", rawEmail);
    this.assertValidTarget("email", target);
    await this.conferir("email", target, code);
  }

  private async emitir(
    channel: VerificationChannel,
    target: string,
    ipAddress: string | undefined,
    motivo: MotivoDoCodigo,
  ): Promise<SendResult> {
    const code = this.generateCode();
    const codeHash = await argon2.hash(code, { type: argon2.argon2id });
    const expiresAt = new Date(Date.now() + this.codeTtlMs);

    // Um pedido por vez pro mesmo destino (a trava do banco vale entre as cópias da API e cai sozinha no fim da
    // transação): pedidos simultâneos passavam todos pela espera de 60 s antes de o primeiro gravar o código.
    const gravado = await this.prisma.$transaction(async (tx) => {
      await travar(tx, `codigo:${channel}:${target}`);
      await this.assertCooldown(tx, channel, target);
      await this.assertDailyCap(tx, channel, target, ipAddress ?? null);
      return tx.verification.create({
        data: {
          channel,
          target,
          codeHash,
          expiresAt,
          ipAddress: ipAddress ?? null,
        },
      });
    });

    if (process.env.NODE_ENV !== "production") {
      this.lastCodeByTarget.set(`${channel}:${target}`, { code, expiresAt });
    }

    try {
      await this.providers[channel].send(target, code, motivo);
    } catch (err) {
      // não saiu: este código não conta na espera nem no limite do dia, a pessoa pode pedir de novo já
      await this.prisma.verification.delete({ where: { id: gravado.id } }).catch(() => undefined);
      throw err;
    }

    return {
      expiresAt,
      cooldownSeconds: Math.ceil(this.cooldownMs / 1000),
      attemptsRemaining: this.maxAttempts,
    };
  }

  async confirm(
    channel: VerificationChannel,
    rawTarget: string,
    code: string,
  ): Promise<ConfirmResult> {
    const target = this.normalize(channel, rawTarget);
    this.assertValidTarget(channel, target);
    await this.conferir(channel, target, code);

    const jti = randomUUID();
    const purpose = channel === "email" ? "email_verification" : "phone_verification";
    const payload: VerificationTokenPayload = { purpose, target, jti };
    const token = await this.jwt.signAsync(payload, {
      expiresIn: this.tokenTtlSeconds,
    });
    const tokenExpiresAt = new Date(Date.now() + this.tokenTtlSeconds * 1000);

    return { verificationToken: token, expiresAt: tokenExpiresAt };
  }

  /** O código bate (formato, validade, tentativas): marca como usado. */
  private async conferir(
    channel: VerificationChannel,
    target: string,
    code: string,
  ): Promise<void> {
    if (!/^\d{6}$/.test(code)) {
      throw new BadRequestException({
        code: "INVALID_CODE_FORMAT",
        message: "O código deve ter 6 dígitos.",
      });
    }

    const verification = await this.prisma.verification.findFirst({
      where: {
        channel,
        target,
        verifiedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!verification) {
      throw new NotFoundException({
        code: "VERIFICATION_NOT_FOUND",
        message: "Nenhum código ativo. Solicite um novo.",
      });
    }

    // A tentativa conta ANTES de conferir, no banco e numa tacada só. Contando depois (lia, conferia, gravava +1),
    // uma rajada de palpites simultâneos lia sempre 0 e todos eram conferidos: dava pra adivinhar o código de
    // "Esqueceu a senha?" de outra pessoa (auditoria de 15/12/2026).
    const tentativa = await this.prisma.verification.updateMany({
      where: { id: verification.id, verifiedAt: null, attempts: { lt: this.maxAttempts } },
      data: { attempts: { increment: 1 } },
    });
    if (tentativa.count === 0) {
      throw new HttpException(
        {
          code: "VERIFICATION_TOO_MANY_ATTEMPTS",
          message: "Muitas tentativas. Solicite um novo código.",
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const ok = await argon2.verify(verification.codeHash, code);
    if (!ok) {
      const restantes = Math.max(0, this.maxAttempts - verification.attempts - 1);
      throw new BadRequestException({
        code: "INVALID_CODE",
        message: `Código incorreto. Tentativas restantes: ${restantes}.`,
      });
    }

    // Uso único, também com dois pedidos ao mesmo tempo: só o primeiro marca.
    const usado = await this.prisma.verification.updateMany({
      where: { id: verification.id, verifiedAt: null },
      data: { verifiedAt: new Date() },
    });
    if (usado.count === 0) {
      throw new NotFoundException({
        code: "VERIFICATION_NOT_FOUND",
        message: "Nenhum código ativo. Solicite um novo.",
      });
    }

    if (process.env.NODE_ENV !== "production") {
      this.lastCodeByTarget.delete(`${channel}:${target}`);
    }
  }

  /**
   * Consome um token previamente emitido (confere e já gasta). Quando o que vem depois pode falhar (criar a
   * conta), use `conferirToken` e só chame `gastarToken` quando deu certo: gastando antes, um erro qualquer no
   * "Criar conta" obrigava a pessoa a refazer a verificação do e-mail.
   */
  async consumeToken(
    token: string,
    expectedChannel: VerificationChannel,
    expectedRawTarget: string,
  ): Promise<void> {
    this.gastarToken(await this.conferirToken(token, expectedChannel, expectedRawTarget));
  }

  /** Marca o comprovante como usado (nesta cópia da API). */
  gastarToken(jti: string): void {
    this.usedJtis.add(jti);
    if (this.usedJtis.size > 10_000) {
      const first = this.usedJtis.values().next().value;
      if (first) this.usedJtis.delete(first);
    }
  }

  /**
   * Confere um token sem gastar e devolve o identificador dele.
   * Valida que: assinatura ok, propósito bate com o canal esperado,
   * target bate com o esperado, e jti ainda não foi usado.
   */
  async conferirToken(
    token: string,
    expectedChannel: VerificationChannel,
    expectedRawTarget: string,
  ): Promise<string> {
    const expectedTarget = this.normalize(expectedChannel, expectedRawTarget);
    const expectedPurpose =
      expectedChannel === "email" ? "email_verification" : "phone_verification";

    let payload: VerificationTokenPayload;
    try {
      payload = await this.jwt.verifyAsync<VerificationTokenPayload>(token);
    } catch {
      throw new ConflictException({
        code: "INVALID_VERIFICATION_TOKEN",
        message: `Verificação de ${expectedChannel === "email" ? "email" : "telefone"} expirada ou inválida.`,
      });
    }
    if (payload.purpose !== expectedPurpose) {
      throw new ConflictException({
        code: "INVALID_VERIFICATION_TOKEN",
        message: "Token de verificação inválido.",
      });
    }
    if (payload.target !== expectedTarget) {
      throw new ConflictException({
        code: "VERIFICATION_TARGET_MISMATCH",
        message: `O ${expectedChannel === "email" ? "email" : "telefone"} verificado é diferente do informado no cadastro.`,
      });
    }
    if (this.usedJtis.has(payload.jti)) {
      throw new ConflictException({
        code: "VERIFICATION_TOKEN_ALREADY_USED",
        message: "Esse comprovante já foi usado. Refaça a verificação.",
      });
    }
    return payload.jti;
  }

  /**
   * DEV-ONLY: retorna o último código gerado pra um (channel, target).
   */
  getLastCodeDev(
    channel: VerificationChannel,
    rawTarget: string,
  ): { code: string; expiresAt: Date } {
    if (process.env.NODE_ENV === "production") {
      throw new NotFoundException({
        code: "NOT_FOUND",
        message: "Endpoint não disponível.",
      });
    }
    const target = this.normalize(channel, rawTarget);
    const entry = this.lastCodeByTarget.get(`${channel}:${target}`);
    if (!entry || entry.expiresAt < new Date()) {
      throw new NotFoundException({
        code: "VERIFICATION_NOT_FOUND",
        message: "Nenhum código ativo.",
      });
    }
    return entry;
  }

  /* --------------------------- helpers --------------------------- */

  private normalize(channel: VerificationChannel, target: string): string {
    const t = (target ?? "").trim();
    if (channel === "email") return t.toLowerCase();
    return t.replace(/\D/g, "");
  }

  private assertValidTarget(channel: VerificationChannel, target: string): void {
    if (channel === "phone") {
      if (target.length < 10 || target.length > 13) {
        throw new BadRequestException({
          code: "INVALID_PHONE",
          message: "Telefone inválido. Use formato com DDD.",
        });
      }
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
      throw new BadRequestException({
        code: "INVALID_EMAIL",
        message: "E-mail inválido.",
      });
    }
  }

  private async assertEmailAvailable(email: string): Promise<void> {
    const exists = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (exists) {
      throw new ConflictException({
        code: "EMAIL_ALREADY_EXISTS",
        message: "Este e-mail já está cadastrado.",
      });
    }
  }

  private async assertCooldown(
    db: Prisma.TransactionClient,
    channel: VerificationChannel,
    target: string,
  ): Promise<void> {
    const cutoff = new Date(Date.now() - this.cooldownMs);
    const recent = await db.verification.findFirst({
      where: { channel, target, createdAt: { gt: cutoff } },
      orderBy: { createdAt: "desc" },
    });
    if (recent) {
      const elapsed = Date.now() - recent.createdAt.getTime();
      const remaining = Math.ceil((this.cooldownMs - elapsed) / 1000);
      throw new HttpException(
        {
          code: "VERIFICATION_COOLDOWN",
          message: `Aguarde ${remaining} segundos antes de pedir um novo código.`,
          details: { cooldownSeconds: remaining },
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private async assertDailyCap(
    db: Prisma.TransactionClient,
    channel: VerificationChannel,
    target: string,
    ipAddress: string | null,
  ): Promise<void> {
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const desteIp = await db.verification.count({
      where: { channel, target, ipAddress, createdAt: { gt: cutoff } },
    });
    const deTodos = await db.verification.count({
      where: { channel, target, createdAt: { gt: cutoff } },
    });
    if (desteIp >= this.maxPerDay || deTodos >= this.maxPerDayGeral) {
      throw new HttpException(
        {
          code: "VERIFICATION_DAILY_CAP",
          message: "Limite diário de códigos atingido. Tente novamente amanhã.",
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private generateCode(): string {
    return String(randomInt(0, 1_000_000)).padStart(6, "0");
  }
}
