import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConsentType, OtpChannel, OtpPurpose, UserRole, UserStatus } from '@maritime/db';
import {
  AuthChannelDto,
  CURRENT_LEGAL_CONSENT_VERSION,
  type LoginWithPasswordDto,
  SelfRegisterRoleDto,
  type SetPasswordDto,
  type StartLinkIdentifierDto,
  type StartLoginOtpDto,
  type StartRegistrationOtpDto,
  type VerifyLinkIdentifierDto,
  type VerifyLoginOtpDto,
  type VerifyRegistrationOtpDto,
} from '@maritime/validation';
import { AuditService } from '../../audit/audit.service';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { CryptoService } from '../crypto/crypto.service';
import { OtpService, type OtpRequestContext } from './otp.service';
import { type IssuedSessionTokens, SessionService } from './session.service';

const PENDING_REG_TTL_SECONDS = 10 * 60;

interface PendingRegistrationPayload {
  role: UserRole;
  passwordHash: string | null;
  consentVersion: string;
}

export interface AuthSessionResponse {
  user: {
    id: string;
    role: UserRole;
    email: string | null;
    phone: string | null;
    emailVerifiedAt: string | null;
    phoneVerifiedAt: string | null;
    hasPassword: boolean;
    status: UserStatus;
  };
  tokens: IssuedSessionTokens;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly redisService: RedisService,
    private readonly cryptoService: CryptoService,
    private readonly otpService: OtpService,
    private readonly sessionService: SessionService,
    private readonly auditService: AuditService,
  ) {}

  private toUserSummary(user: {
    id: string;
    role: UserRole;
    email: string | null;
    phone: string | null;
    emailVerifiedAt: Date | null;
    phoneVerifiedAt: Date | null;
    passwordHash: string | null;
    status: UserStatus;
  }): AuthSessionResponse['user'] {
    return {
      id: user.id,
      role: user.role,
      email: user.email,
      phone: user.phone,
      emailVerifiedAt: user.emailVerifiedAt ? user.emailVerifiedAt.toISOString() : null,
      phoneVerifiedAt: user.phoneVerifiedAt ? user.phoneVerifiedAt.toISOString() : null,
      hasPassword: Boolean(user.passwordHash),
      status: user.status,
    };
  }

  private resolveTargetInput(channel: AuthChannelDto, email?: string, phone?: string): string {
    if (channel === AuthChannelDto.EMAIL) {
      if (!email) {
        throw new BadRequestException({ code: 'EMAIL_REQUIRED', message: 'Email is required.' });
      }
      return email;
    }
    if (!phone) {
      throw new BadRequestException({ code: 'PHONE_REQUIRED', message: 'Phone is required.' });
    }
    return phone;
  }

  private toPrismaChannel(channel: AuthChannelDto): OtpChannel {
    return channel === AuthChannelDto.EMAIL ? OtpChannel.EMAIL : OtpChannel.PHONE;
  }

  private pendingRegKey(channel: OtpChannel, target: string): string {
    return `pending_reg:${channel}:${this.cryptoService.sha256Hex(target)}`;
  }

  async startRegistrationOtp(dto: StartRegistrationOtpDto, context: OtpRequestContext) {
    if (!dto.acceptTerms || !dto.acceptRecruiterVisibility) {
      throw new BadRequestException({
        code: 'CONSENT_REQUIRED',
        message:
          'You must accept the terms, privacy policy, and recruiter contact visibility notice.',
      });
    }

    const channel = this.toPrismaChannel(dto.channel);
    const rawTarget = this.resolveTargetInput(dto.channel, dto.email, dto.phone);
    const normalized = this.otpService.normalizeTarget(channel, rawTarget);

    const existing = await this.prismaService.db.user.findUnique({
      where:
        channel === OtpChannel.EMAIL ? { email: normalized.target } : { phone: normalized.target },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException({
        code: 'IDENTIFIER_ALREADY_REGISTERED',
        message: 'An account with this identifier already exists. Please sign in instead.',
      });
    }

    const role =
      dto.role === SelfRegisterRoleDto.RECRUITER ? UserRole.RECRUITER : UserRole.APPLICANT;
    const passwordHash = dto.password ? await this.cryptoService.hashPassword(dto.password) : null;

    const pendingPayload: PendingRegistrationPayload = {
      role,
      passwordHash,
      consentVersion: dto.consentVersion ?? CURRENT_LEGAL_CONSENT_VERSION,
    };

    await this.redisService.setWithTtl(
      this.pendingRegKey(channel, normalized.target),
      JSON.stringify(pendingPayload),
      PENDING_REG_TTL_SECONDS,
    );

    return this.otpService.issueOtp({
      channel,
      purpose: OtpPurpose.REGISTER,
      rawTarget: normalized.target,
      context,
    });
  }

  async verifyRegistrationOtp(
    dto: VerifyRegistrationOtpDto,
    context: OtpRequestContext,
  ): Promise<AuthSessionResponse> {
    const channel = this.toPrismaChannel(dto.channel);
    const rawTarget = this.resolveTargetInput(dto.channel, dto.email, dto.phone);

    const verified = await this.otpService.verifyOtp({
      channel,
      purpose: OtpPurpose.REGISTER,
      rawTarget,
      code: dto.code,
      context,
    });

    const pendingRaw = await this.redisService.get(this.pendingRegKey(channel, verified.target));
    if (!pendingRaw) {
      throw new BadRequestException({
        code: 'REGISTRATION_EXPIRED',
        message: 'Registration session expired. Please restart registration.',
      });
    }

    const pending = JSON.parse(pendingRaw) as PendingRegistrationPayload;
    const now = new Date();

    const user = await this.prismaService.db.$transaction(async (tx) => {
      const existing = await tx.user.findUnique({
        where:
          channel === OtpChannel.EMAIL ? { email: verified.target } : { phone: verified.target },
        select: { id: true },
      });

      if (existing) {
        throw new ConflictException({
          code: 'IDENTIFIER_ALREADY_REGISTERED',
          message: 'An account with this identifier already exists.',
        });
      }

      const created = await tx.user.create({
        data: {
          role: pending.role,
          email: channel === OtpChannel.EMAIL ? verified.target : null,
          phone: channel === OtpChannel.PHONE ? verified.target : null,
          emailVerifiedAt: channel === OtpChannel.EMAIL ? now : null,
          phoneVerifiedAt: channel === OtpChannel.PHONE ? now : null,
          passwordHash: pending.passwordHash,
          status: UserStatus.ACTIVE,
        },
      });

      await tx.consentRecord.createMany({
        data: [
          {
            userId: created.id,
            consentType: ConsentType.TERMS_AND_PRIVACY,
            version: pending.consentVersion,
            acceptedAt: now,
            ipAddress: context.ipAddress,
            userAgent: context.userAgent ?? null,
          },
          {
            userId: created.id,
            consentType: ConsentType.RECRUITER_CONTACT_VISIBILITY,
            version: pending.consentVersion,
            acceptedAt: now,
            ipAddress: context.ipAddress,
            userAgent: context.userAgent ?? null,
          },
        ],
      });

      await tx.authOtp.update({
        where: { id: verified.otpId },
        data: { userId: created.id },
      });

      return created;
    });

    await this.redisService.delete(this.pendingRegKey(channel, verified.target));

    await this.auditService.log({
      actorUserId: user.id,
      actorRole: user.role,
      action: 'USER_REGISTERED',
      resource: 'users',
      targetId: user.id,
      afterData: {
        role: user.role,
        channel,
        hasPassword: Boolean(user.passwordHash),
      },
      ipAddress: context.ipAddress,
      userAgent: context.userAgent ?? null,
      requestId: context.requestId ?? null,
    });

    const tokens = await this.sessionService.createSession({
      userId: user.id,
      role: user.role,
      isAdminSession: false,
      deviceId: context.deviceId,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent ?? null,
      requestId: context.requestId ?? null,
    });

    return {
      user: this.toUserSummary(user),
      tokens,
    };
  }

  private async findPublicUserForLogin(channel: OtpChannel, target: string) {
    const user = await this.prismaService.db.user.findUnique({
      where: channel === OtpChannel.EMAIL ? { email: target } : { phone: target },
      include: { roleRef: true },
    });

    if (!user || user.roleRef.isAdminRole) {
      throw new UnauthorizedException({
        code: 'ACCOUNT_NOT_FOUND',
        message: 'No public account was found for that identifier.',
      });
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException({
        code: 'ACCOUNT_SUSPENDED',
        message: 'Your account has been suspended. Please contact support.',
      });
    }

    return user;
  }

  async startLoginOtp(dto: StartLoginOtpDto, context: OtpRequestContext) {
    const channel = this.toPrismaChannel(dto.channel);
    const rawTarget = this.resolveTargetInput(dto.channel, dto.email, dto.phone);
    const normalized = this.otpService.normalizeTarget(channel, rawTarget);
    const user = await this.findPublicUserForLogin(channel, normalized.target);

    return this.otpService.issueOtp({
      channel,
      purpose: OtpPurpose.LOGIN,
      rawTarget: normalized.target,
      userId: user.id,
      context,
    });
  }

  async verifyLoginOtp(
    dto: VerifyLoginOtpDto,
    context: OtpRequestContext,
  ): Promise<AuthSessionResponse> {
    const channel = this.toPrismaChannel(dto.channel);
    const rawTarget = this.resolveTargetInput(dto.channel, dto.email, dto.phone);

    const verified = await this.otpService.verifyOtp({
      channel,
      purpose: OtpPurpose.LOGIN,
      rawTarget,
      code: dto.code,
      context,
    });

    const user = await this.findPublicUserForLogin(channel, verified.target);

    const tokens = await this.sessionService.createSession({
      userId: user.id,
      role: user.role,
      isAdminSession: false,
      deviceId: context.deviceId,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent ?? null,
      requestId: context.requestId ?? null,
    });

    await this.auditService.log({
      actorUserId: user.id,
      actorRole: user.role,
      action: 'USER_LOGIN_OTP',
      resource: 'sessions',
      targetId: tokens.sessionId,
      afterData: { channel },
      ipAddress: context.ipAddress,
      userAgent: context.userAgent ?? null,
      requestId: context.requestId ?? null,
    });

    return {
      user: this.toUserSummary(user),
      tokens,
    };
  }

  async loginWithPassword(
    dto: LoginWithPasswordDto,
    context: OtpRequestContext,
  ): Promise<AuthSessionResponse> {
    const channel = this.toPrismaChannel(dto.channel);
    const rawTarget = this.resolveTargetInput(dto.channel, dto.email, dto.phone);
    const normalized = this.otpService.normalizeTarget(channel, rawTarget);
    const user = await this.findPublicUserForLogin(channel, normalized.target);

    if (!user.passwordHash) {
      throw new UnauthorizedException({
        code: 'PASSWORD_NOT_SET',
        message: 'Password login is not enabled for this account. Please sign in with OTP.',
      });
    }

    const valid = await this.cryptoService.verifyPassword(user.passwordHash, dto.password);
    if (!valid) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid credentials.',
      });
    }

    const tokens = await this.sessionService.createSession({
      userId: user.id,
      role: user.role,
      isAdminSession: false,
      deviceId: context.deviceId,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent ?? null,
      requestId: context.requestId ?? null,
    });

    await this.auditService.log({
      actorUserId: user.id,
      actorRole: user.role,
      action: 'USER_LOGIN_PASSWORD',
      resource: 'sessions',
      targetId: tokens.sessionId,
      afterData: { channel },
      ipAddress: context.ipAddress,
      userAgent: context.userAgent ?? null,
      requestId: context.requestId ?? null,
    });

    return {
      user: this.toUserSummary(user),
      tokens,
    };
  }

  async refreshPublicSession(
    rawRefreshToken: string,
    context: { ipAddress?: string | null; userAgent?: string | null; requestId?: string | null },
  ): Promise<AuthSessionResponse> {
    const rotated = await this.sessionService.rotateRefreshToken(rawRefreshToken, false, context);
    const user = await this.prismaService.db.user.findUniqueOrThrow({
      where: { id: rotated.userId },
    });

    return {
      user: this.toUserSummary(user),
      tokens: {
        sessionId: rotated.sessionId,
        accessToken: rotated.accessToken,
        refreshToken: rotated.refreshToken,
        expiresAt: rotated.expiresAt,
      },
    };
  }

  async logoutCurrent(sessionId: string, userId: string): Promise<void> {
    await this.sessionService.revokeSession(sessionId, userId, 'USER_LOGOUT');
  }

  async logoutDevice(targetSessionId: string, userId: string): Promise<void> {
    await this.sessionService.revokeSession(targetSessionId, userId, 'USER_REVOKE_DEVICE');
  }

  async logoutEverywhere(
    userId: string,
    context: OtpRequestContext,
  ): Promise<{ revokedCount: number }> {
    const revokedCount = await this.sessionService.revokeAllUserSessions(userId, 'USER_LOGOUT_ALL');
    await this.auditService.log({
      actorUserId: userId,
      action: 'USER_LOGOUT_ALL',
      resource: 'sessions',
      targetId: userId,
      afterData: { revokedCount },
      ipAddress: context.ipAddress,
      userAgent: context.userAgent ?? null,
      requestId: context.requestId ?? null,
    });
    return { revokedCount };
  }

  async getMe(userId: string) {
    const user = await this.prismaService.db.user.findUniqueOrThrow({
      where: { id: userId },
    });
    const sessions = await this.sessionService.listActiveSessions(userId);
    return {
      user: this.toUserSummary(user),
      sessions,
    };
  }

  async startLinkIdentifier(
    userId: string,
    dto: StartLinkIdentifierDto,
    context: OtpRequestContext,
  ) {
    const channel = this.toPrismaChannel(dto.channel);
    const rawTarget = this.resolveTargetInput(dto.channel, dto.email, dto.phone);
    const normalized = this.otpService.normalizeTarget(channel, rawTarget);

    const conflict = await this.prismaService.db.user.findUnique({
      where:
        channel === OtpChannel.EMAIL ? { email: normalized.target } : { phone: normalized.target },
      select: { id: true },
    });

    if (conflict && conflict.id !== userId) {
      throw new ConflictException({
        code: 'IDENTIFIER_OWNED_BY_OTHER_ACCOUNT',
        message: 'This identifier is already linked to another account. Accounts cannot be merged.',
      });
    }

    if (conflict && conflict.id === userId) {
      throw new ConflictException({
        code: 'IDENTIFIER_ALREADY_LINKED',
        message: 'This identifier is already linked to your account.',
      });
    }

    return this.otpService.issueOtp({
      channel,
      purpose: OtpPurpose.LINK_IDENTIFIER,
      rawTarget: normalized.target,
      userId,
      context,
    });
  }

  async verifyLinkIdentifier(
    userId: string,
    dto: VerifyLinkIdentifierDto,
    context: OtpRequestContext,
  ) {
    const channel = this.toPrismaChannel(dto.channel);
    const rawTarget = this.resolveTargetInput(dto.channel, dto.email, dto.phone);

    const verified = await this.otpService.verifyOtp({
      channel,
      purpose: OtpPurpose.LINK_IDENTIFIER,
      rawTarget,
      code: dto.code,
      context,
    });

    if (verified.userId && verified.userId !== userId) {
      throw new ForbiddenException({
        code: 'OTP_USER_MISMATCH',
        message: 'Verification request does not belong to the signed-in user.',
      });
    }

    const updatedUser = await this.prismaService.db.$transaction(async (tx) => {
      const conflict = await tx.user.findUnique({
        where:
          channel === OtpChannel.EMAIL ? { email: verified.target } : { phone: verified.target },
        select: { id: true },
      });

      if (conflict && conflict.id !== userId) {
        throw new ConflictException({
          code: 'IDENTIFIER_OWNED_BY_OTHER_ACCOUNT',
          message: 'This identifier is already linked to another account.',
        });
      }

      const now = new Date();
      return tx.user.update({
        where: { id: userId },
        data:
          channel === OtpChannel.EMAIL
            ? { email: verified.target, emailVerifiedAt: now }
            : { phone: verified.target, phoneVerifiedAt: now },
      });
    });

    await this.auditService.log({
      actorUserId: userId,
      actorRole: updatedUser.role,
      action: 'USER_IDENTIFIER_LINKED',
      resource: 'users',
      targetId: userId,
      afterData: { channel },
      ipAddress: context.ipAddress,
      userAgent: context.userAgent ?? null,
      requestId: context.requestId ?? null,
    });

    return {
      user: this.toUserSummary(updatedUser),
    };
  }

  async setPassword(userId: string, dto: SetPasswordDto, context: OtpRequestContext) {
    const passwordHash = await this.cryptoService.hashPassword(dto.password);
    const updatedUser = await this.prismaService.db.user.update({
      where: { id: userId },
      data: { passwordHash },
    });

    await this.auditService.log({
      actorUserId: userId,
      actorRole: updatedUser.role,
      action: 'USER_PASSWORD_UPDATED',
      resource: 'users',
      targetId: userId,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent ?? null,
      requestId: context.requestId ?? null,
    });

    return { user: this.toUserSummary(updatedUser) };
  }
}
