/**
 * AuthService — Regras 6, 7.
 *
 * Cadastro público: verificação dupla (email + phone) + CPF único + CNPJ p/ lojista.
 * Todos os campos pessoais (PII) nunca em log (Regra 29).
 */
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Plan, StoreSellingStatus, User, UserRole } from "@prisma/client";

import { newUserSubscription } from "../../common/promo";
import * as argon2 from "argon2";
import * as crypto from "crypto";

import { CnpjService } from "../cnpj/cnpj.service";
import { isAutomotiveCnae } from "../cnpj/automotive-cnae";
import { CnpjValidator } from "../cnpj/cnpj.validator";
import { CpfValidator } from "../cpf/cpf.validator";
import { StoreInvitesService } from "../store-invites/store-invites.service";
import { VerificationService } from "../verification/verification.service";
import { PrismaService } from "../../prisma/prisma.service";
import { LoginDto } from "./dto/login.dto";
import { RegisterFuncionarioDto } from "./dto/register-funcionario.dto";
import { RegisterLojistaDto } from "./dto/register-lojista.dto";
import { RegisterRevendedorDto } from "./dto/register-revendedor.dto";

export interface AuthTokenPayload {
  sub: string;
  sid: string;
  role: UserRole;
}

export interface AuthContext {
  ipAddress?: string;
  userAgent?: string;
  deviceLabel?: string;
}

export interface AuthResult {
  token: string;
  refreshToken: string;
  expiresAt: Date;
  sessionId: string;
  user: SafeUser;
}

export type SafeUser = Omit<User, "passwordHash">;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  private readonly sessionTtlDays = 7;
  private readonly refreshGraceMs = 30_000;
  private readonly refreshRenewFraction = 0.3; // rotaciona so nos ultimos 30% de vida
  private readonly refreshTtlDays = 90;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly cnpjService: CnpjService,
    private readonly verificationService: VerificationService,
    private readonly storeInvites: StoreInvitesService,
  ) {}

  async registerRevendedor(dto: RegisterRevendedorDto, ctx: AuthContext): Promise<AuthResult> {
    await this.verificationService.consumeToken(dto.emailVerificationToken, "email", dto.email);
    if (dto.phoneVerificationToken) {
      await this.verificationService.consumeToken(dto.phoneVerificationToken, "phone", dto.phone);
    }
    await this.ensureEmailAvailable(dto.email);

    const cpf = this.normalizeCpf(dto.cpf);
    await this.ensureCpfValid(cpf);
    await this.ensureCpfAvailable(cpf);

    const passwordHash = await this.hashPassword(dto.password);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase(),
        passwordHash,
        name: dto.name,
        phone: this.normalizePhone(dto.phone),
        cpf,
        role: UserRole.revendedor,
        ...newUserSubscription(),
        // o DTO só passa com acceptTerms = true: guarda quando aceitou os termos e a privacidade
        termsAcceptedAt: new Date(),
      },
    });

    return this.createSessionAndIssueToken(user, ctx);
  }

  /**
   * Lojista só entra convidado pelo admin (StoreInvitesService): o convite diz o e-mail da conta e
   * prova que ele é do lojista (por isso não tem código de e-mail). A loja já nasce liberada pra
   * vender (decisão de 09/12: quem o admin convidou não precisa de aprovação). O convite é marcado
   * como usado na mesma transação que cria a loja.
   */
  async registerLojista(dto: RegisterLojistaDto, ctx: AuthContext): Promise<AuthResult> {
    const convite = await this.storeInvites.conferir(dto.inviteToken);
    const email = convite.email;
    if (dto.phoneVerificationToken) {
      await this.verificationService.consumeToken(dto.phoneVerificationToken, "phone", dto.phone);
    }
    await this.ensureEmailAvailable(email);

    const cpf = this.normalizeCpf(dto.cpf);
    await this.ensureCpfValid(cpf);
    await this.ensureCpfAvailable(cpf);

    const cnpj = CnpjValidator.normalize(dto.cnpj);
    if (!CnpjValidator.isValid(cnpj)) {
      throw new ConflictException({
        code: "INVALID_CNPJ_FORMAT",
        message: "CNPJ inválido.",
      });
    }

    const existing = await this.prisma.store.findUnique({ where: { cnpj } });
    if (existing) {
      throw new ConflictException({
        code: "CNPJ_ALREADY_EXISTS",
        message: "Este CNPJ já está cadastrado no RadarAuto.",
      });
    }

    const lookup = await this.cnpjService.lookup(cnpj);

    if (lookup.status !== "ATIVA") {
      throw new ConflictException({
        code: "CNPJ_INACTIVE",
        message: `Este CNPJ não está ativo na Receita Federal (situação: ${lookup.status}).`,
      });
    }

    if (!isAutomotiveCnae(lookup.mainActivityCode, lookup.secondaryActivityCodes)) {
      throw new ConflictException({
        code: "CNPJ_NOT_AUTOMOTIVE",
        message:
          "Este CNPJ não pertence ao ramo automotivo. O RadarAuto é exclusivo para lojas e revendas de veículos.",
      });
    }

    const passwordHash = await this.hashPassword(dto.password);
    const normalizedPhone = this.normalizePhone(dto.phone);

    const user = await this.prisma.$transaction(async (tx) => {
      await this.storeInvites.usar(convite.id, tx);
      const store = await tx.store.create({
        data: {
          sellingStatus: StoreSellingStatus.APPROVED,
          name: lookup.tradeName ?? lookup.legalName,
          legalName: lookup.legalName,
          tradeName: lookup.tradeName,
          cnpj,
          initials: this.buildInitials(lookup.tradeName ?? lookup.legalName),
          phone: lookup.phone ?? normalizedPhone,
          whatsapp: normalizedPhone,
          email: lookup.email,
          city: lookup.city,
          state: lookup.state.toUpperCase(),
          since: lookup.openedAt ? this.parseYear(lookup.openedAt) : new Date().getFullYear(),
        },
      });

      return tx.user.create({
        data: {
          email,
          passwordHash,
          name: dto.name,
          phone: normalizedPhone,
          cpf,
          role: UserRole.lojista,
          ...newUserSubscription(),
          storeId: store.id,
          termsAcceptedAt: new Date(),
        },
      });
    });

    return this.createSessionAndIssueToken(user, ctx);
  }

  async registerFuncionario(dto: RegisterFuncionarioDto, actor: SafeUser): Promise<SafeUser> {
    if (actor.role !== UserRole.lojista || !actor.storeId) {
      throw new ForbiddenException({
        code: "FORBIDDEN",
        message: "Apenas lojistas podem cadastrar funcionários.",
      });
    }
    await this.ensureEmailAvailable(dto.email);
    const passwordHash = await this.hashPassword(dto.password);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase(),
        passwordHash,
        name: dto.name,
        phone: "",
        role: UserRole.funcionario,
        plan: Plan.free,
        storeId: actor.storeId,
      },
    });
    return this.stripPassword(user);
  }

  async login(dto: LoginDto, ctx: AuthContext): Promise<AuthResult> {
    const email = dto.email.toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });

    const genericError = new UnauthorizedException({
      code: "INVALID_CREDENTIALS",
      message: "Email ou senha incorretos.",
    });

    if (!user || user.deletedAt) throw genericError;
    if (!user.active) {
      throw new ForbiddenException({
        code: "ACCOUNT_DISABLED",
        message: "Sua conta está inativa. Fale com a Flashcar.",
      });
    }

    if (!user.passwordHash) {
      throw new UnauthorizedException({
        code: "ACCOUNT_NOT_ACTIVATED",
        message: "Conta ainda nao foi ativada. Use o link do convite recebido por email.",
      });
    }
    const ok = await argon2.verify(user.passwordHash, dto.password);
    if (!ok) throw genericError;

    return this.createSessionAndIssueToken(user, ctx);
  }

  async logout(sessionId: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async logoutAll(userId: string): Promise<{ revoked: number }> {
    const result = await this.prisma.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { revoked: result.count };
  }

  async validateSession(userId: string, sessionId: string): Promise<SafeUser> {
    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
      include: { user: true },
    });

    const invalid = new UnauthorizedException({
      code: "SESSION_INVALID",
      message: "Sessão inválida ou expirada.",
    });

    if (!session) throw invalid;
    if (session.userId !== userId) throw invalid;
    if (session.revokedAt) throw invalid;
    if (session.expiresAt < new Date()) throw invalid;
    if (!session.user || session.user.deletedAt || !session.user.active) throw invalid;

    // O "visto por último" da sessão fica com o LastSeenInterceptor (uma gravação por minuto, esperada).
    // Aqui não grava mais: a gravação solta (sem await) congelava junto com a cópia da API na Vercel e
    // segurava a única ligação com o banco — 09/12/2026, ver o cabeçalho do interceptor.
    return this.stripPassword(session.user);
  }

  async listActiveSessions(userId: string): Promise<
    Array<{
      id: string;
      ipAddress: string | null;
      deviceLabel: string | null;
      lastSeenAt: Date;
      createdAt: Date;
    }>
  > {
    return this.prisma.session.findMany({
      where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
      select: { id: true, ipAddress: true, deviceLabel: true, lastSeenAt: true, createdAt: true },
      orderBy: { lastSeenAt: "desc" },
    });
  }

  async isEmailAvailable(email: string): Promise<boolean> {
    const exists = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      select: { id: true },
    });
    return !exists;
  }

  async isCpfAvailable(rawCpf: string): Promise<boolean> {
    const cpf = this.normalizeCpf(rawCpf);
    if (!CpfValidator.isValid(cpf)) return false;
    const exists = await this.prisma.user.findUnique({
      where: { cpf },
      select: { id: true },
    });
    return !exists;
  }

  private async ensureEmailAvailable(email: string): Promise<void> {
    const exists = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      select: { id: true },
    });
    if (exists) {
      throw new ConflictException({
        code: "EMAIL_ALREADY_EXISTS",
        message: "Este email já está cadastrado.",
      });
    }
  }

  private async ensureCpfValid(cpf: string): Promise<void> {
    if (!CpfValidator.isValid(cpf)) {
      throw new ConflictException({
        code: "INVALID_CPF",
        message: "CPF inválido.",
      });
    }
  }

  private async ensureCpfAvailable(cpf: string): Promise<void> {
    const exists = await this.prisma.user.findUnique({
      where: { cpf },
      select: { id: true },
    });
    if (exists) {
      throw new ConflictException({
        code: "CPF_ALREADY_EXISTS",
        message: "Este CPF já está cadastrado.",
      });
    }
  }

  private normalizeCpf(cpf: string): string {
    return CpfValidator.normalize(cpf);
  }

  private async hashPassword(plain: string): Promise<string> {
    return argon2.hash(plain, { type: argon2.argon2id });
  }

  private async createSessionAndIssueToken(user: User, ctx: AuthContext): Promise<AuthResult> {
    // Sessao unica para todos os papeis, exceto lojista (dono da conta pode usar
    // em varios dispositivos). Ao logar, revoga as sessoes ativas anteriores; como
    // o JwtStrategy e o refresh validam revokedAt a cada chamada, o dispositivo
    // antigo cai na proxima requisicao.
    // o gestor (11/12/2026) usa vários aparelhos como o dono
    if (user.role !== "lojista" && user.role !== "gestor") {
      await this.prisma.session.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + this.sessionTtlDays);

    const refreshExpiresAt = new Date();
    refreshExpiresAt.setDate(refreshExpiresAt.getDate() + this.refreshTtlDays);

    // Refresh token: random forte. No banco fica apenas o hash (nunca o valor cru).
    const refreshToken = crypto.randomBytes(48).toString("base64url");
    const refreshTokenHash = await argon2.hash(refreshToken, { type: argon2.argon2id });

    const session = await this.prisma.session.create({
      data: {
        userId: user.id,
        ipAddress: ctx.ipAddress ?? null,
        userAgent: ctx.userAgent ?? null,
        deviceLabel: ctx.deviceLabel ?? null,
        expiresAt,
        refreshTokenHash,
        refreshExpiresAt,
      },
    });

    const payload: AuthTokenPayload = { sub: user.id, sid: session.id, role: user.role };
    const token = await this.jwt.signAsync(payload);

    return {
      token,
      refreshToken,
      expiresAt,
      sessionId: session.id,
      user: this.stripPassword(user),
    };
  }

  /**
   * Renova o access token a partir de um refresh token valido.
   * Valida: sessao existe, nao revogada, refresh nao expirado e hash confere.
   * Emite um novo access token (mesmo sid) e estende a sessao (expiresAt = agora + sessionTtlDays, limitado ao fim
   * do refresh) em todos os caminhos. O refresh token so e trocado nos ultimos 30% da vida (rotacao "lazy").
   */
  async refreshAccessToken(
    sessionId: string,
    refreshToken: string,
  ): Promise<{ token: string; refreshToken: string; expiresAt: Date; sessionId: string }> {
    const invalid = new UnauthorizedException({
      code: "REFRESH_INVALID",
      message: "Sessão expirada. Faça login novamente.",
    });
    if (!sessionId || !refreshToken) throw invalid;

    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
      include: { user: true },
    });
    if (!session) throw invalid;
    if (!session.user || session.user.deletedAt || !session.user.active) throw invalid;
    if (!session.refreshTokenHash || !session.refreshExpiresAt) throw invalid;
    if (session.refreshExpiresAt < new Date()) throw invalid;

    if (session.revokedAt) {
      throw new UnauthorizedException({
        code: "SESSION_INVALID",
        message: "Sessão encerrada. Faça login novamente.",
      });
    }

    const matchesCurrent = await argon2
      .verify(session.refreshTokenHash, refreshToken)
      .catch(() => false);

    let matchesParentInGrace = false;
    if (!matchesCurrent && session.prevRefreshTokenHash && session.refreshRotatedAt) {
      const withinGrace = Date.now() - session.refreshRotatedAt.getTime() <= this.refreshGraceMs;
      if (withinGrace) {
        matchesParentInGrace = await argon2
          .verify(session.prevRefreshTokenHash, refreshToken)
          .catch(() => false);
      }
    }

    if (!matchesCurrent && !matchesParentInGrace) {
      await this.prisma.session
        .update({
          where: { id: session.id },
          data: { revokedAt: new Date(), reuseDetectedAt: new Date() },
        })
        .catch(() => undefined);
      this.logger.warn({ msg: "auth.refresh.reuse_detected", sessionId: session.id });
      throw new UnauthorizedException({
        code: "SESSION_INVALID",
        message: "Detectamos uso indevido da sessão. Faça login novamente.",
      });
    }

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + this.sessionTtlDays);
    const cappedExpiresAt =
      expiresAt > session.refreshExpiresAt ? session.refreshExpiresAt : expiresAt;

    const payload: AuthTokenPayload = {
      sub: session.userId,
      sid: session.id,
      role: session.user.role,
    };
    const token = await this.jwt.signAsync(payload);

    // Caso pai-na-graca: outra requisicao concorrente (outra aba) JA rotacionou.
    // NAO rotacionamos de novo — senao cada aba geraria um token divergente e a
    // "perdedora" cairia como reuse depois. Devolvemos o MESMO refresh token que
    // veio (o pai, ainda valido na graca) + um access token novo. Assim as abas
    // convergem pro mesmo token e ninguem e deslogado.
    if (matchesParentInGrace) {
      // Grava a nova validade: o validateSession confere session.expiresAt em todo pedido.
      await this.prisma.session.update({
        where: { id: session.id },
        data: { expiresAt: cappedExpiresAt, lastSeenAt: new Date() },
      });
      return {
        token,
        refreshToken,
        expiresAt: cappedExpiresAt,
        sessionId: session.id,
      };
    }

    // Rotacao "lazy": so troca o refresh token quando esta perto de expirar
    // (ultimos refreshRenewFraction da vida). No uso normal, devolve o MESMO
    // token — assim multiplas abas nunca divergem. Rotacao-a-cada-uso deslogava
    // abas paralelas: quando uma rotaciona, as outras ficam com token orfao.
    const refreshLifetimeMs = this.refreshTtlDays * 24 * 60 * 60 * 1000;
    const remainingMs = session.refreshExpiresAt.getTime() - Date.now();
    const shouldRotate = remainingMs < refreshLifetimeMs * this.refreshRenewFraction;

    if (!shouldRotate) {
      // Uso normal: novo access token, MESMO refresh token, e a sessão ganha mais sessionTtlDays. Antes só o
      // lastSeenAt era gravado e todo mundo caía no 7º dia, mesmo usando todo dia (auditoria 09/12/2026).
      await this.prisma.session.update({
        where: { id: session.id },
        data: { expiresAt: cappedExpiresAt, lastSeenAt: new Date() },
      });
      return { token, refreshToken, expiresAt: cappedExpiresAt, sessionId: session.id };
    }

    // Perto de expirar: rotaciona e estende a janela do refresh.
    const newRefreshToken = crypto.randomBytes(48).toString("base64url");
    const newRefreshHash = await argon2.hash(newRefreshToken, { type: argon2.argon2id });
    const newRefreshExpiresAt = new Date();
    newRefreshExpiresAt.setDate(newRefreshExpiresAt.getDate() + this.refreshTtlDays);

    await this.prisma.session.update({
      where: { id: session.id },
      data: {
        prevRefreshTokenHash: session.refreshTokenHash,
        refreshTokenHash: newRefreshHash,
        refreshRotatedAt: new Date(),
        refreshExpiresAt: newRefreshExpiresAt,
        expiresAt: cappedExpiresAt,
        lastSeenAt: new Date(),
      },
    });

    return {
      token,
      refreshToken: newRefreshToken,
      expiresAt: cappedExpiresAt,
      sessionId: session.id,
    };
  }
  private stripPassword(user: User): SafeUser {
    const { passwordHash: _ph, ...safe } = user as User & Record<string, unknown>;
    return safe as SafeUser;
  }

  private buildInitials(name: string): string {
    const words = name.trim().split(/\s+/);
    const first = words[0]?.[0] ?? "";
    const second = words[1]?.[0] ?? words[0]?.[1] ?? "";
    return (first + second).toUpperCase();
  }

  private normalizePhone(phone: string): string {
    return phone.replace(/\D/g, "");
  }

  private parseYear(dateStr: string): number {
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
      const year = dateStr.split("/")[2];
      const parsed = year ? Number(year) : NaN;
      if (!Number.isNaN(parsed)) return parsed;
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const year = dateStr.split("-")[0];
      const parsed = year ? Number(year) : NaN;
      if (!Number.isNaN(parsed)) return parsed;
    }
    const d = new Date(dateStr);
    return Number.isNaN(d.getTime()) ? new Date().getFullYear() : d.getFullYear();
  }
}
