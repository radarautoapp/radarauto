/**
 * AuthService — Regras 6, 7.
 *
 * Cadastro público: verificação dupla (email + phone) + CPF único + CNPJ p/ lojista.
 * Todos os campos pessoais (PII) nunca em log (Regra 29).
 *
 * Várias unidades (11/12/2026): o gestor e o dono podem estar em mais de uma unidade (StoreMember). Cada
 * aparelho guarda a unidade escolhida (Session.storeId); o validateSession devolve a pessoa COMO ELA ESTÁ
 * nessa unidade (storeId e papel dela), então todo o resto da API segue usando user.storeId/user.role.
 * User.storeId/role = a unidade "de casa" (a última escolhida, a que abre no próximo login).
 */
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { StoreMemberStatus, StoreSellingStatus, User, UserRole } from "@prisma/client";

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

/** Uma unidade da pessoa, pro seletor do menu da conta (11/12/2026). */
export interface UnidadeDaConta {
  storeId: string;
  nome: string;
  iniciais: string;
  logoUrl: string | null;
  cidade: string;
  uf: string;
  papel: UserRole;
  /** É a unidade aberta neste aparelho. */
  ativa: boolean;
}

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
    // os comprovantes só são gastos depois que a conta nasceu: se algo falhar no meio, "Criar conta" de novo funciona
    const comprovantes = [
      await this.verificationService.conferirToken(dto.emailVerificationToken, "email", dto.email),
    ];
    if (dto.phoneVerificationToken) {
      comprovantes.push(
        await this.verificationService.conferirToken(
          dto.phoneVerificationToken,
          "phone",
          dto.phone,
        ),
      );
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
    comprovantes.forEach((jti) => this.verificationService.gastarToken(jti));

    return this.createSessionAndIssueToken(user, ctx);
  }

  /**
   * Lojista só entra convidado pelo admin (StoreInvitesService): o convite diz o e-mail da conta e
   * prova que ele é do lojista (por isso não tem código de e-mail). A loja já nasce liberada pra
   * vender (decisão de 09/12: quem o admin convidou não precisa de aprovação). O convite é marcado
   * como usado na mesma transação que cria a loja. Nome e CPF da pessoa são opcionais (14/12/2026: o
   * site não pede mais): sem nome, a conta leva o nome da loja (dá pra trocar em Minha conta); sem CPF,
   * fica vazio. Se vierem, continuam conferidos (CPF válido e livre).
   */
  async registerLojista(dto: RegisterLojistaDto, ctx: AuthContext): Promise<AuthResult> {
    const convite = await this.storeInvites.conferir(dto.inviteToken);
    const email = convite.email;
    const comprovanteDoTelefone = dto.phoneVerificationToken
      ? await this.verificationService.conferirToken(dto.phoneVerificationToken, "phone", dto.phone)
      : null;
    await this.ensureEmailAvailable(email);

    // o CPF é opcional (14/12/2026); se vier, tem que ser válido e livre
    const cpf = dto.cpf?.trim() ? this.normalizeCpf(dto.cpf) : null;
    if (cpf !== null) {
      await this.ensureCpfValid(cpf);
      await this.ensureCpfAvailable(cpf);
    }

    const { cnpj, lookup } = await this.lojaPeloCnpj(dto.cnpj);
    // sem o nome da pessoa (14/12/2026), a conta leva o nome da loja
    const nomeDaConta = dto.name?.trim() || this.nomeDaLoja(lookup);

    const passwordHash = await this.hashPassword(dto.password);
    const normalizedPhone = this.normalizePhone(dto.phone);

    const user = await this.prisma.$transaction(async (tx) => {
      await this.storeInvites.usar(convite.id, tx);
      const store = await tx.store.create({
        data: {
          sellingStatus: StoreSellingStatus.APPROVED,
          name: this.nomeDaLoja(lookup),
          legalName: lookup.legalName,
          tradeName: lookup.tradeName,
          cnpj,
          initials: this.buildInitials(this.nomeDaLoja(lookup)),
          phone: lookup.phone?.trim() || normalizedPhone,
          whatsapp: normalizedPhone,
          email: lookup.email,
          city: lookup.city,
          state: lookup.state.toUpperCase(),
          since: lookup.openedAt ? this.parseYear(lookup.openedAt) : new Date().getFullYear(),
        },
      });

      const dono = await tx.user.create({
        data: {
          email,
          passwordHash,
          name: nomeDaConta,
          phone: normalizedPhone,
          cpf,
          role: UserRole.lojista,
          ...newUserSubscription(),
          storeId: store.id,
          termsAcceptedAt: new Date(),
        },
      });
      // o vínculo com a unidade (11/12/2026)
      await tx.storeMember.create({
        data: {
          userId: dono.id,
          storeId: store.id,
          role: UserRole.lojista,
          status: StoreMemberStatus.ACTIVE,
        },
      });
      return dono;
    });
    if (comprovanteDoTelefone) this.verificationService.gastarToken(comprovanteDoTelefone);

    return this.createSessionAndIssueToken(user, ctx);
  }

  async login(dto: LoginDto, ctx: AuthContext): Promise<AuthResult> {
    const email = dto.email.toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });

    const genericError = new UnauthorizedException({
      code: "INVALID_CREDENTIALS",
      message: "E-mail ou senha incorretos.",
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
        message: "Conta ainda não foi ativada. Use o link do convite que chegou no e-mail.",
      });
    }
    const ok = await argon2.verify(user.passwordHash, dto.password);
    if (!ok) throw genericError;

    return this.createSessionAndIssueToken(user, ctx);
  }

  // ─── "Esqueceu a senha?" (14/12/2026, versão B · código no e-mail, escolhida pelo Matheus) ───────────
  // 1) o código vai pro e-mail; 2) a pessoa digita o código e recebe o comprovante (15 min); 3) cria a
  // senha nova e já entra. Nunca diz se o e-mail tem conta (a resposta do 1 é sempre igual). O comprovante
  // leva uma "digital" da conta: depois que a senha ou o e-mail muda, ele não vale mais (uso único). Trocar a
  // senha derruba as sessões dos outros aparelhos. Vale pra todo mundo, inclusive o administrador
  // (15/12/2026: "preciso do esqueceu senha pro admin"): o código vai pro e-mail da conta dele.

  /** 1) Manda o código — a mesma resposta tendo ou não conta com esse e-mail. */
  async pedirCodigoDaSenha(
    email: string,
    ipAddress?: string,
  ): Promise<{ cooldownSeconds: number; expiresAt: string }> {
    const alvo = email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email: alvo } });
    if (this.podeTrocarSenha(user)) {
      try {
        const r = await this.verificationService.sendPasswordResetCode(alvo, ipAddress);
        return { cooldownSeconds: r.cooldownSeconds, expiresAt: r.expiresAt.toISOString() };
      } catch (e) {
        // espera entre envios ou limite do dia: responde igual (não entrega quem tem conta)
        if (!(e instanceof HttpException) || e.getStatus() !== HttpStatus.TOO_MANY_REQUESTS)
          throw e;
      }
    }
    return { cooldownSeconds: 60, expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString() };
  }

  /** 2) Confere o código e devolve o comprovante pra criar a senha nova. */
  async conferirCodigoDaSenha(email: string, code: string): Promise<{ resetToken: string }> {
    const alvo = email.trim().toLowerCase();
    await this.verificationService.confirmPasswordResetCode(alvo, code);
    const user = await this.prisma.user.findUnique({ where: { email: alvo } });
    if (!this.podeTrocarSenha(user)) {
      throw new BadRequestException({ code: "INVALID_CODE", message: "Código incorreto." });
    }
    const resetToken = await this.jwt.signAsync(
      { purpose: "password_reset", sub: user.id, fp: this.digitalDaConta(user) },
      { expiresIn: 15 * 60 },
    );
    return { resetToken };
  }

  /** 3) Cria a senha nova, derruba as outras sessões e já entra. */
  async criarSenhaNova(
    resetToken: string,
    password: string,
    ctx: AuthContext,
  ): Promise<AuthResult> {
    const invalido = new BadRequestException({
      code: "RESET_TOKEN_INVALID",
      message: "Esse código venceu ou já foi usado. Peça um novo.",
    });
    let payload: { purpose?: string; sub?: string; fp?: string };
    try {
      payload = await this.jwt.verifyAsync(resetToken);
    } catch {
      throw invalido;
    }
    if (payload.purpose !== "password_reset" || !payload.sub || !payload.fp) throw invalido;
    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!this.podeTrocarSenha(user) || this.digitalDaConta(user) !== payload.fp) {
      throw invalido;
    }
    if (password.length < 8) {
      throw new BadRequestException({
        code: "WEAK_PASSWORD",
        message: "A senha precisa ter pelo menos 8 caracteres.",
      });
    }
    const passwordHash = await this.hashPassword(password);
    const [atualizado] = await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: user.id }, data: { passwordHash } }),
      this.prisma.session.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
    this.logger.log({ msg: "auth.password_reset", userId: user.id });
    return this.createSessionAndIssueToken(atualizado, ctx);
  }

  /** Conta que pode criar senha nova por e-mail: ativa, com senha e não apagada (qualquer papel). */
  private podeTrocarSenha(user: User | null): user is User & { passwordHash: string } {
    return !!user && !user.deletedAt && user.active && !!user.passwordHash;
  }

  /** A "digital" que vai no comprovante: muda com a senha e com o e-mail de entrada (o admin pode trocar). */
  private digitalDaConta(user: { passwordHash: string; email: string }): string {
    return crypto
      .createHash("sha256")
      .update(`${user.passwordHash}|${user.email}`)
      .digest("hex")
      .slice(0, 16);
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
    return this.stripPassword(await this.naUnidade(session.user, session.storeId));
  }

  /**
   * A pessoa como ela está na unidade escolhida no aparelho (11/12/2026): storeId e papel dessa unidade.
   * Só consulta o vínculo quando a unidade do aparelho é outra que a "de casa" (quem tem uma unidade só não
   * paga nada a mais). Vínculo que não existe mais (tirado da equipe): volta pra "de casa".
   */
  private async naUnidade(user: User, storeId: string | null): Promise<User> {
    if (!storeId || storeId === user.storeId) return user;
    const vinculo = await this.prisma.storeMember.findFirst({
      where: { userId: user.id, storeId, status: StoreMemberStatus.ACTIVE, deletedAt: null },
      select: { storeId: true, role: true },
    });
    return vinculo ? { ...user, storeId: vinculo.storeId, role: vinculo.role } : user;
  }

  /** As unidades da pessoa (vínculos aceitos, de lojas que existem), pro seletor do menu da conta. */
  async unidades(user: SafeUser): Promise<UnidadeDaConta[]> {
    const vinculos = await this.prisma.storeMember.findMany({
      where: {
        userId: user.id,
        status: StoreMemberStatus.ACTIVE,
        deletedAt: null,
        store: { deletedAt: null },
      },
      select: {
        role: true,
        store: {
          select: { id: true, name: true, initials: true, logoUrl: true, city: true, state: true },
        },
      },
      orderBy: { store: { name: "asc" } },
    });
    return vinculos.map((v) => ({
      storeId: v.store.id,
      nome: v.store.name,
      iniciais: v.store.initials,
      logoUrl: v.store.logoUrl,
      cidade: v.store.city,
      uf: v.store.state,
      papel: v.role,
      ativa: v.store.id === user.storeId,
    }));
  }

  /**
   * Troca a unidade deste aparelho (11/12/2026) e guarda como a "de casa" (abre nela no próximo login).
   * Só pra unidade em que a pessoa está (vínculo aceito).
   */
  async trocarUnidade(userId: string, sessionId: string, storeId: string): Promise<SafeUser> {
    const vinculo = await this.prisma.storeMember.findFirst({
      where: {
        userId,
        storeId,
        status: StoreMemberStatus.ACTIVE,
        deletedAt: null,
        store: { deletedAt: null },
      },
      select: { storeId: true, role: true },
    });
    if (!vinculo) {
      throw new NotFoundException({
        code: "UNIT_NOT_FOUND",
        message: "Você não está nessa unidade.",
      });
    }
    const [, user] = await this.prisma.$transaction([
      this.prisma.session.update({ where: { id: sessionId }, data: { storeId: vinculo.storeId } }),
      this.prisma.user.update({
        where: { id: userId },
        data: { storeId: vinculo.storeId, role: vinculo.role },
      }),
    ]);
    this.logger.log({ msg: "unidade.trocada", userId, storeId: vinculo.storeId });
    return this.stripPassword(user);
  }

  /**
   * Unidade nova pra quem já tem conta (11/12/2026): o admin convidou o e-mail de alguém que já é dono ou
   * gestor; ele entra com a conta dele e só manda o CNPJ. Cria a loja (liberada pra vender, como no
   * cadastro de lojista), o vínculo de dono e já abre o aparelho nela.
   */
  async registrarNovaUnidade(
    user: SafeUser,
    sessionId: string,
    dto: { inviteToken: string; cnpj: string },
  ): Promise<SafeUser> {
    const convite = await this.storeInvites.conferir(dto.inviteToken);
    if (convite.email.toLowerCase() !== user.email.toLowerCase()) {
      throw new ForbiddenException({
        code: "INVITE_OTHER_EMAIL",
        message: "Esse convite é de outro e-mail. Entre com a conta do e-mail convidado.",
      });
    }
    if (user.role !== UserRole.lojista && user.role !== UserRole.gestor) {
      throw new ForbiddenException({
        code: "NOT_A_STORE_OWNER",
        message: "Só quem já é dono ou gestor numa unidade pode cadastrar outra com a mesma conta.",
      });
    }
    const { cnpj, lookup } = await this.lojaPeloCnpj(dto.cnpj);

    const store = await this.prisma.$transaction(async (tx) => {
      await this.storeInvites.usar(convite.id, tx);
      const loja = await tx.store.create({
        data: {
          sellingStatus: StoreSellingStatus.APPROVED,
          name: this.nomeDaLoja(lookup),
          legalName: lookup.legalName,
          tradeName: lookup.tradeName,
          cnpj,
          initials: this.buildInitials(this.nomeDaLoja(lookup)),
          // o telefone da Receita; sem ele, o da pessoa (dá pra trocar depois na Loja)
          phone: lookup.phone?.trim() || user.phone || "",
          whatsapp: user.phone ?? null,
          email: lookup.email,
          city: lookup.city,
          state: lookup.state.toUpperCase(),
          since: lookup.openedAt ? this.parseYear(lookup.openedAt) : new Date().getFullYear(),
        },
      });
      await tx.storeMember.create({
        data: {
          userId: user.id,
          storeId: loja.id,
          role: UserRole.lojista,
          status: StoreMemberStatus.ACTIVE,
        },
      });
      return loja;
    });

    this.logger.log({ msg: "unidade.nova", userId: user.id, storeId: store.id });
    return this.trocarUnidade(user.id, sessionId, store.id);
  }

  /** Confere o CNPJ (formato, já cadastrado, situação ATIVA na Receita e ramo automotivo) e devolve a consulta. */
  private async lojaPeloCnpj(
    cnpjBruto: string,
  ): Promise<{ cnpj: string; lookup: Awaited<ReturnType<CnpjService["lookup"]>> }> {
    const cnpj = CnpjValidator.normalize(cnpjBruto);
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
        message: "Este CNPJ já está cadastrado na Flashcar.",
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
          "Este CNPJ não pertence ao ramo automotivo. A Flashcar é exclusiva para lojas e revendas de veículos.",
      });
    }
    return { cnpj, lookup };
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
        message: "Este e-mail já está cadastrado.",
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
        // o aparelho abre na unidade "de casa" (a última escolhida) — 11/12/2026
        storeId: user.storeId ?? null,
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
  ): Promise<{ token: string; refreshToken?: string; expiresAt: Date; sessionId: string }> {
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
    // "perdedora" cairia como reuse depois. Vai so um access token novo, SEM refresh token:
    // devolvendo o pai, a aba atrasada gravava o token velho por cima do novo (as abas dividem o
    // armazenamento) e dias depois a pessoa caia com "uso indevido da sessao" (15/12/2026).
    if (matchesParentInGrace) {
      // Grava a nova validade: o validateSession confere session.expiresAt em todo pedido.
      await this.prisma.session.update({
        where: { id: session.id },
        data: { expiresAt: cappedExpiresAt, lastSeenAt: new Date() },
      });
      return { token, expiresAt: cappedExpiresAt, sessionId: session.id };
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

    // Só troca se ninguém trocou desde a leitura: duas abas ao mesmo tempo gravavam duas trocas e uma delas ficava
    // com um token que o banco não conhecia mais. Quem chega depois leva só o access token novo.
    const troca = await this.prisma.session.updateMany({
      where: { id: session.id, refreshTokenHash: session.refreshTokenHash },
      data: {
        prevRefreshTokenHash: session.refreshTokenHash,
        refreshTokenHash: newRefreshHash,
        refreshRotatedAt: new Date(),
        refreshExpiresAt: newRefreshExpiresAt,
        expiresAt: cappedExpiresAt,
        lastSeenAt: new Date(),
      },
    });
    if (troca.count === 0) return { token, expiresAt: cappedExpiresAt, sessionId: session.id };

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

  /**
   * O nome da loja na vitrine: o fantasia ou, sem ele, a razão social. A Receita manda o fantasia vazio ("") em
   * muitos CNPJs, e a loja nascia sem nome nenhum. Razão social de MEI antigo termina com o CPF da pessoa: ele sai.
   */
  private nomeDaLoja(lookup: { tradeName: string | null; legalName: string }): string {
    const fantasia = lookup.tradeName?.trim();
    if (fantasia) return fantasia;
    return lookup.legalName.trim().replace(/\s+\d{11}$/, "") || lookup.legalName.trim();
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
