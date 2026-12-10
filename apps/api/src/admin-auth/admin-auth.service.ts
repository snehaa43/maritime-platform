import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OtpChannel, OtpPurpose, UserRole, UserStatus } from '@maritime/db';
import { adminInviteTemplate } from '@maritime/emails';
import {
  type AcceptAdminInviteDto,
  AdminInviteRoleDto,
  type AdminLoginStartDto,
  type AdminLoginVerifyOtpDto,
  type AdminTotpVerifyDto,
  type CreateAdminInviteDto,
  normalizeEmail,
} from '@maritime/validation';
import { AuditService } from '../audit/audit.service';
import { CryptoService } from '../auth/crypto/crypto.service';
import { OtpService, type OtpRequestContext } from '../auth/services/otp.service';
import { type IssuedSessionTokens, SessionService } from '../auth/services/session.service';
import { TokenService } from '../auth/tokens/token.service';
import { PrismaService } from '../prisma/prisma.service';
import { EMAIL_PROVIDER, type IEmailProvider } from '../providers/email/email-provider.interface';
import { RedisService } from '../redis/redis.service';
import { TotpService } from './totp.service';

const ADMIN_LOGIN_FAIL_MAX = 5;
const ADMIN_LOGIN_FAIL_WINDOW_MS = 15 * 60 * 1000;
const ADMIN_INVITE_TTL_HOURS = 24;

function roleToDisplayLabel(role: UserRole): string {
  switch (role) {
    case UserRole.SUPER_ADMIN:
      return 'Super Admin';
    case UserRole.VERIFICATION_OFFICER:
      return 'Verification Officer';
    case UserRole.SUPPORT_AGENT:
      return 'Support Agent';
    case UserRole.FINANCE:
      return 'Finance (Read-Only)';
    default:
      return role;
  }
}

@Injectable()
export class AdminAuthService {
  private readonly appAdminUrl: string;

  constructor(
    private readonly prismaService: PrismaService,
    private readonly redisService: RedisService,
    private readonly cryptoService: CryptoService,
    private readonly tokenService: TokenService,
    private readonly otpService: OtpService,
    private readonly sessionService: SessionService,
    private readonly totpService: TotpService,
    private readonly auditService: AuditService,
    configService: ConfigService,
    @Inject(EMAIL_PROVIDER) private readonly emailProvider: IEmailProvider,
  ) {
    this.appAdminUrl = configService.getOrThrow<string>('APP_ADMIN_URL').replace(/\/+$/, '');
  }

  /**
   * Step 1 of admin login: verifies admin role + Argon2id password, then sends Email OTP.
   */
  async startLogin(dto: AdminLoginStartDto, context: OtpRequestContext) {
    const email = normalizeEmail(dto.email);
    const emailHash = this.cryptoService.sha256Hex(email);

    const failLimit = await this.redisService.consumeRateLimit(
      `rl:admin:pw-check:${emailHash}`,
      ADMIN_LOGIN_FAIL_MAX * 2,
      ADMIN_LOGIN_FAIL_WINDOW_MS,
    );
    if (!failLimit.allowed) {
      throw new UnauthorizedException({
        code: 'ADMIN_LOGIN_RATE_LIMITED',
        message: 'Too many admin sign-in attempts. Please try again later.',
      });
    }

    const user = await this.prismaService.db.user.findUnique({
      where: { email },
      include: { roleRef: true },
    });

    if (!user || !user.roleRef.isAdminRole || !user.passwordHash) {
      throw new UnauthorizedException({
        code: 'INVALID_ADMIN_CREDENTIALS',
        message: 'Invalid administrator credentials.',
      });
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException({
        code: 'ACCOUNT_SUSPENDED',
        message: 'This administrator account is suspended.',
      });
    }

    const validPassword = await this.cryptoService.verifyPassword(user.passwordHash, dto.password);
    if (!validPassword) {
      await this.auditService.log({
        actorUserId: user.id,
        actorRole: user.role,
        action: 'ADMIN_LOGIN_PASSWORD_FAILED',
        resource: 'users',
        targetId: user.id,
        ipAddress: context.ipAddress,
        userAgent: context.userAgent ?? null,
        requestId: context.requestId ?? null,
      });
      throw new UnauthorizedException({
        code: 'INVALID_ADMIN_CREDENTIALS',
        message: 'Invalid administrator credentials.',
      });
    }

    return this.otpService.issueOtp({
      channel: OtpChannel.EMAIL,
      purpose: OtpPurpose.ADMIN_LOGIN,
      rawTarget: email,
      userId: user.id,
      context,
    });
  }

  /**
   * Step 2 of admin login: verifies Email OTP and issues a short-lived MFA challenge token.
   * On first login (or after MFA reset), generates and stores an encrypted TOTP secret.
   */
  async verifyLoginOtp(dto: AdminLoginVerifyOtpDto, context: OtpRequestContext) {
    const email = normalizeEmail(dto.email);

    const verified = await this.otpService.verifyOtp({
      channel: OtpChannel.EMAIL,
      purpose: OtpPurpose.ADMIN_LOGIN,
      rawTarget: email,
      code: dto.code,
      context,
    });

    const user = await this.prismaService.db.user.findUnique({
      where: { email: verified.target },
      include: { roleRef: true },
    });

    if (!user || !user.roleRef.isAdminRole || user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException({
        code: 'INVALID_ADMIN_CREDENTIALS',
        message: 'Administrator account is unavailable.',
      });
    }

    const challengeToken = this.tokenService.signMfaChallengeToken(user.id);

    if (!user.totpEnabledAt) {
      const { base32Secret, otpauthUri } = this.totpService.generateSecret(email);
      const encryptedSecret = this.cryptoService.encryptTotpSecret(base32Secret);

      await this.prismaService.db.user.update({
        where: { id: user.id },
        data: {
          totpSecretEncrypted: encryptedSecret,
          totpEnabledAt: null,
        },
      });

      return {
        status: 'MFA_SETUP_REQUIRED' as const,
        challengeToken,
        otpauthUri,
      };
    }

    return {
      status: 'MFA_REQUIRED' as const,
      challengeToken,
      otpauthUri: null,
    };
  }

  /**
   * Step 3 of admin login: verifies TOTP code (or single-use recovery code) and issues an isolated admin session.
   */
  async verifyMfaAndCreateSession(
    dto: AdminTotpVerifyDto,
    context: OtpRequestContext,
  ): Promise<{
    user: { id: string; email: string | null; role: UserRole };
    tokens: IssuedSessionTokens;
    recoveryCodes: string[] | null;
  }> {
    const claims = this.tokenService.verifyMfaChallengeToken(dto.challengeToken);

    const mfaAttemptLimit = await this.redisService.consumeRateLimit(
      `rl:admin:mfa:${claims.sub}`,
      ADMIN_LOGIN_FAIL_MAX,
      ADMIN_LOGIN_FAIL_WINDOW_MS,
    );
    if (!mfaAttemptLimit.allowed) {
      throw new UnauthorizedException({
        code: 'ADMIN_MFA_RATE_LIMITED',
        message: 'Too many MFA verification attempts. Please wait 15 minutes.',
      });
    }

    const user = await this.prismaService.db.user.findUnique({
      where: { id: claims.sub },
      include: { roleRef: true },
    });

    if (
      !user ||
      !user.roleRef.isAdminRole ||
      user.status !== UserStatus.ACTIVE ||
      !user.totpSecretEncrypted
    ) {
      throw new UnauthorizedException({
        code: 'ADMIN_MFA_UNAVAILABLE',
        message: 'Administrator MFA configuration is unavailable.',
      });
    }

    let verified = false;
    let usedRecovery = false;

    if (dto.totpCode) {
      const decryptedSecret = this.cryptoService.decryptTotpSecret(user.totpSecretEncrypted);
      verified = this.totpService.verifyCode(decryptedSecret, dto.totpCode);
    } else if (dto.recoveryCode) {
      if (!user.totpEnabledAt) {
        throw new BadRequestException({
          code: 'MFA_SETUP_REQUIRED',
          message: 'Complete TOTP enrollment before using recovery codes.',
        });
      }
      const normalizedCode = dto.recoveryCode.trim().toUpperCase();
      const codeHash = this.cryptoService.sha256Hex(normalizedCode);

      const matched = await this.prismaService.db.adminMfaRecoveryCode.updateMany({
        where: {
          userId: user.id,
          codeHash,
          usedAt: null,
        },
        data: {
          usedAt: new Date(),
        },
      });

      if (matched.count === 1) {
        verified = true;
        usedRecovery = true;
      }
    }

    if (!verified) {
      await this.auditService.log({
        actorUserId: user.id,
        actorRole: user.role,
        action: 'ADMIN_MFA_FAILED',
        resource: 'users',
        targetId: user.id,
        ipAddress: context.ipAddress,
        userAgent: context.userAgent ?? null,
        requestId: context.requestId ?? null,
      });
      throw new UnauthorizedException({
        code: 'INVALID_MFA_CODE',
        message: 'Invalid authenticator or recovery code.',
      });
    }

    let issuedRecoveryCodes: string[] | null = null;
    if (!user.totpEnabledAt) {
      const generatedCodes = this.totpService.generateRecoveryCodes(8);
      await this.prismaService.db.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: user.id },
          data: { totpEnabledAt: new Date() },
        });
        await tx.adminMfaRecoveryCode.deleteMany({ where: { userId: user.id } });
        await tx.adminMfaRecoveryCode.createMany({
          data: generatedCodes.map((code) => ({
            userId: user.id,
            codeHash: this.cryptoService.sha256Hex(code),
          })),
        });
      });
      issuedRecoveryCodes = generatedCodes;
    }

    const tokens = await this.sessionService.createSession({
      userId: user.id,
      role: user.role,
      isAdminSession: true,
      deviceId: context.deviceId,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent ?? null,
      requestId: context.requestId ?? null,
    });

    await this.auditService.log({
      actorUserId: user.id,
      actorRole: user.role,
      action: usedRecovery ? 'ADMIN_LOGIN_RECOVERY_CODE' : 'ADMIN_LOGIN_MFA',
      resource: 'sessions',
      targetId: tokens.sessionId,
      afterData: { firstTimeEnrollment: issuedRecoveryCodes !== null },
      ipAddress: context.ipAddress,
      userAgent: context.userAgent ?? null,
      requestId: context.requestId ?? null,
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      tokens,
      recoveryCodes: issuedRecoveryCodes,
    };
  }

  async refreshAdminSession(
    rawRefreshToken: string,
    context: { ipAddress?: string | null; userAgent?: string | null; requestId?: string | null },
  ) {
    const rotated = await this.sessionService.rotateRefreshToken(rawRefreshToken, true, context);
    const user = await this.prismaService.db.user.findUniqueOrThrow({
      where: { id: rotated.userId },
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      tokens: {
        sessionId: rotated.sessionId,
        accessToken: rotated.accessToken,
        refreshToken: rotated.refreshToken,
        expiresAt: rotated.expiresAt,
      },
    };
  }

  async logoutAdmin(sessionId: string, userId: string): Promise<void> {
    await this.sessionService.revokeSession(sessionId, userId, 'ADMIN_LOGOUT');
  }

  async getAdminMe(userId: string) {
    const user = await this.prismaService.db.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        totpEnabledAt: true,
      },
    });
    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        status: user.status,
        totpEnabledAt: user.totpEnabledAt ? user.totpEnabledAt.toISOString() : null,
      },
    };
  }

  async createInvite(actorUserId: string, dto: CreateAdminInviteDto, context: OtpRequestContext) {
    const email = normalizeEmail(dto.email);
    const existingUser = await this.prismaService.db.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existingUser) {
      throw new ConflictException({
        code: 'USER_ALREADY_EXISTS',
        message: 'A user with this email already exists.',
      });
    }

    const inviter = await this.prismaService.db.user.findUniqueOrThrow({
      where: { id: actorUserId },
      select: { id: true, email: true, role: true },
    });

    const roleMap: Record<AdminInviteRoleDto, UserRole> = {
      [AdminInviteRoleDto.SUPER_ADMIN]: UserRole.SUPER_ADMIN,
      [AdminInviteRoleDto.VERIFICATION_OFFICER]: UserRole.VERIFICATION_OFFICER,
      [AdminInviteRoleDto.SUPPORT_AGENT]: UserRole.SUPPORT_AGENT,
      [AdminInviteRoleDto.FINANCE]: UserRole.FINANCE,
    };
    const targetRole = roleMap[dto.role];

    const rawToken = this.cryptoService.generateRandomToken(32);
    const tokenHash = this.cryptoService.sha256Hex(rawToken);
    const expiresAt = new Date(Date.now() + ADMIN_INVITE_TTL_HOURS * 60 * 60 * 1000);

    const invite = await this.prismaService.db.adminInvite.create({
      data: {
        email,
        role: targetRole,
        tokenHash,
        invitedByUserId: actorUserId,
        expiresAt,
      },
    });

    const inviteUrl = `${this.appAdminUrl}/invite/accept?token=${rawToken}`;
    const rendered = adminInviteTemplate.render({
      inviteUrl,
      roleLabel: roleToDisplayLabel(targetRole),
      invitedByEmail: inviter.email ?? 'Super Admin',
      expiresInHours: ADMIN_INVITE_TTL_HOURS,
    });

    await this.emailProvider.sendEmail({
      to: email,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });

    await this.auditService.log({
      actorUserId,
      actorRole: inviter.role,
      action: 'ADMIN_INVITE_CREATED',
      resource: 'admin_invites',
      targetId: invite.id,
      afterData: { email, role: targetRole, expiresAt: expiresAt.toISOString() },
      ipAddress: context.ipAddress,
      userAgent: context.userAgent ?? null,
      requestId: context.requestId ?? null,
    });

    return {
      inviteId: invite.id,
      email: invite.email,
      role: invite.role,
      expiresAt: invite.expiresAt.toISOString(),
    };
  }

  async acceptInvite(dto: AcceptAdminInviteDto, context: OtpRequestContext) {
    const tokenHash = this.cryptoService.sha256Hex(dto.token.trim());
    const now = new Date();

    const invite = await this.prismaService.db.adminInvite.findUnique({
      where: { tokenHash },
    });

    if (!invite || invite.revokedAt !== null || invite.acceptedAt !== null) {
      throw new BadRequestException({
        code: 'INVITE_INVALID',
        message: 'Invitation token is invalid or has already been used.',
      });
    }

    if (invite.expiresAt <= now) {
      throw new BadRequestException({
        code: 'INVITE_EXPIRED',
        message: 'Invitation token has expired.',
      });
    }

    const passwordHash = await this.cryptoService.hashPassword(dto.password);

    const createdAdmin = await this.prismaService.db.$transaction(async (tx) => {
      const existing = await tx.user.findUnique({
        where: { email: invite.email },
        select: { id: true },
      });
      if (existing) {
        throw new ConflictException({
          code: 'USER_ALREADY_EXISTS',
          message: 'An account with this email already exists.',
        });
      }

      const claimed = await tx.adminInvite.updateMany({
        where: {
          id: invite.id,
          acceptedAt: null,
          revokedAt: null,
          expiresAt: { gt: now },
        },
        data: { acceptedAt: now },
      });
      if (claimed.count === 0) {
        throw new BadRequestException({
          code: 'INVITE_INVALID',
          message: 'Invitation token is no longer valid.',
        });
      }

      return tx.user.create({
        data: {
          email: invite.email,
          emailVerifiedAt: now,
          role: invite.role,
          passwordHash,
          status: UserStatus.ACTIVE,
        },
      });
    });

    await this.auditService.log({
      actorUserId: createdAdmin.id,
      actorRole: createdAdmin.role,
      action: 'ADMIN_INVITE_ACCEPTED',
      resource: 'admin_invites',
      targetId: invite.id,
      afterData: { userId: createdAdmin.id, role: createdAdmin.role },
      ipAddress: context.ipAddress,
      userAgent: context.userAgent ?? null,
      requestId: context.requestId ?? null,
    });

    return {
      userId: createdAdmin.id,
      email: createdAdmin.email,
      role: createdAdmin.role,
      mfaSetupRequiredOnNextLogin: true,
    };
  }

  async resetAdminMfa(
    actorUserId: string,
    targetUserId: string,
    reason: string,
    context: OtpRequestContext,
  ) {
    const target = await this.prismaService.db.user.findUnique({
      where: { id: targetUserId },
      include: { roleRef: true },
    });

    if (!target) {
      throw new NotFoundException({ code: 'USER_NOT_FOUND', message: 'User not found.' });
    }
    if (!target.roleRef.isAdminRole) {
      throw new BadRequestException({
        code: 'NOT_AN_ADMIN',
        message: 'Target account is not an administrator.',
      });
    }

    await this.prismaService.db.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: targetUserId },
        data: {
          totpSecretEncrypted: null,
          totpEnabledAt: null,
        },
      });
      await tx.adminMfaRecoveryCode.deleteMany({ where: { userId: targetUserId } });
      await tx.session.updateMany({
        where: { userId: targetUserId, revokedAt: null },
        data: { revokedAt: new Date(), revokedReason: 'ADMIN_MFA_RESET' },
      });
    });

    await this.auditService.log({
      actorUserId,
      actorRole: UserRole.SUPER_ADMIN,
      action: 'ADMIN_MFA_RESET',
      resource: 'users',
      targetId: targetUserId,
      afterData: { reason },
      ipAddress: context.ipAddress,
      userAgent: context.userAgent ?? null,
      requestId: context.requestId ?? null,
    });

    return { reset: true, targetUserId };
  }

  async suspendUser(
    actorUserId: string,
    actorRole: UserRole,
    targetUserId: string,
    reason: string,
    context: OtpRequestContext,
  ) {
    if (actorUserId === targetUserId) {
      throw new BadRequestException({
        code: 'CANNOT_SUSPEND_SELF',
        message: 'You cannot suspend your own account.',
      });
    }

    const target = await this.prismaService.db.user.findUnique({ where: { id: targetUserId } });
    if (!target) {
      throw new NotFoundException({ code: 'USER_NOT_FOUND', message: 'User not found.' });
    }

    const now = new Date();
    const revokedCount = await this.prismaService.db.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: targetUserId },
        data: {
          status: UserStatus.SUSPENDED,
          suspendedAt: now,
          suspensionReason: reason,
        },
      });
      const revoked = await tx.session.updateMany({
        where: { userId: targetUserId, revokedAt: null },
        data: { revokedAt: now, revokedReason: 'ACCOUNT_SUSPENDED' },
      });
      return revoked.count;
    });

    await this.auditService.log({
      actorUserId,
      actorRole,
      action: 'USER_SUSPENDED',
      resource: 'users',
      targetId: targetUserId,
      beforeData: { status: target.status },
      afterData: { status: UserStatus.SUSPENDED, reason, revokedCount },
      ipAddress: context.ipAddress,
      userAgent: context.userAgent ?? null,
      requestId: context.requestId ?? null,
    });

    return { userId: targetUserId, status: UserStatus.SUSPENDED, revokedSessions: revokedCount };
  }

  async reactivateUser(
    actorUserId: string,
    actorRole: UserRole,
    targetUserId: string,
    reason: string,
    context: OtpRequestContext,
  ) {
    const target = await this.prismaService.db.user.findUnique({ where: { id: targetUserId } });
    if (!target) {
      throw new NotFoundException({ code: 'USER_NOT_FOUND', message: 'User not found.' });
    }

    await this.prismaService.db.user.update({
      where: { id: targetUserId },
      data: {
        status: UserStatus.ACTIVE,
        suspendedAt: null,
        suspensionReason: null,
      },
    });

    await this.auditService.log({
      actorUserId,
      actorRole,
      action: 'USER_REACTIVATED',
      resource: 'users',
      targetId: targetUserId,
      beforeData: { status: target.status },
      afterData: { status: UserStatus.ACTIVE, reason },
      ipAddress: context.ipAddress,
      userAgent: context.userAgent ?? null,
      requestId: context.requestId ?? null,
    });

    return { userId: targetUserId, status: UserStatus.ACTIVE };
  }

  async forceSignOutUser(
    actorUserId: string,
    actorRole: UserRole,
    targetUserId: string,
    reason: string,
    context: OtpRequestContext,
  ) {
    const target = await this.prismaService.db.user.findUnique({ where: { id: targetUserId } });
    if (!target) {
      throw new NotFoundException({ code: 'USER_NOT_FOUND', message: 'User not found.' });
    }

    const revokedCount = await this.sessionService.revokeAllUserSessions(
      targetUserId,
      'FORCED_SIGN_OUT',
    );

    await this.auditService.log({
      actorUserId,
      actorRole,
      action: 'USER_FORCED_SIGN_OUT',
      resource: 'sessions',
      targetId: targetUserId,
      afterData: { reason, revokedCount },
      ipAddress: context.ipAddress,
      userAgent: context.userAgent ?? null,
      requestId: context.requestId ?? null,
    });

    return { userId: targetUserId, revokedSessions: revokedCount };
  }
}
