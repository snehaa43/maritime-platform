import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OtpChannel, OtpPurpose, OtpStatus } from '@maritime/db';
import { emailOtpTemplate } from '@maritime/emails';
import { NodeEnv, normalizeEmail, parseAndValidatePhone } from '@maritime/validation';
import { AuditService } from '../../audit/audit.service';
import { PrismaService } from '../../prisma/prisma.service';
import {
  EMAIL_PROVIDER,
  type IEmailProvider,
} from '../../providers/email/email-provider.interface';
import { type ISmsProvider, SMS_PROVIDER } from '../../providers/sms/sms-provider.interface';
import { RedisService } from '../../redis/redis.service';
import { CryptoService } from '../crypto/crypto.service';

export const OTP_EXPIRY_MINUTES = 5;
export const OTP_MAX_ATTEMPTS = 5;
export const RESEND_COOLDOWN_MS = 60_000;
const HOUR_MS = 60 * 60 * 1000;
const VERIFY_WINDOW_MS = 30 * 60 * 1000;
const LOCKOUT_TTL_SECONDS = 15 * 60;
const DAY_TTL_SECONDS = 25 * 60 * 60;

const EMAIL_MAX_PER_HOUR = 5;
const EMAIL_IP_MAX_PER_HOUR = 15;
const PHONE_MAX_PER_HOUR = 5;
const PHONE_DEVICE_MAX_PER_HOUR = 5;
const PHONE_IP_MAX_PER_HOUR = 10;
const VERIFY_FAIL_MAX_PER_30M = 10;

export interface OtpRequestContext {
  ipAddress: string;
  deviceId: string;
  userAgent?: string | null;
  requestId?: string | null;
}

export interface IssueOtpInput {
  channel: OtpChannel;
  purpose: OtpPurpose;
  rawTarget: string;
  userId?: string | null;
  context: OtpRequestContext;
}

export interface IssueOtpResult {
  otpId: string;
  channel: OtpChannel;
  maskedTarget: string;
  expiresAt: string;
  resendCooldownSeconds: number;
}

export interface VerifyOtpInput {
  channel: OtpChannel;
  purpose: OtpPurpose;
  rawTarget: string;
  code: string;
  context: OtpRequestContext;
}

export interface VerifiedOtpRecord {
  otpId: string;
  target: string;
  userId: string | null;
}

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return '***';
  const head = local.slice(0, Math.min(2, local.length));
  return `${head}***@${domain}`;
}

function maskPhone(e164: string): string {
  if (e164.length <= 6) return '***';
  return `${e164.slice(0, 3)}******${e164.slice(-4)}`;
}

function purposeToLabel(purpose: OtpPurpose): string {
  switch (purpose) {
    case OtpPurpose.REGISTER:
      return 'Registration';
    case OtpPurpose.LOGIN:
      return 'Sign In';
    case OtpPurpose.LINK_IDENTIFIER:
      return 'Link Account Identifier';
    case OtpPurpose.ADMIN_LOGIN:
      return 'Admin Sign In';
  }
}

@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name);
  private readonly allowedCountryCodes: string[];
  private readonly smsDailyGlobalCap: number;
  private readonly fixedDevEmailOtp: string | null;

  constructor(
    private readonly prismaService: PrismaService,
    private readonly redisService: RedisService,
    private readonly cryptoService: CryptoService,
    private readonly auditService: AuditService,
    configService: ConfigService,
    @Inject(EMAIL_PROVIDER) private readonly emailProvider: IEmailProvider,
    @Inject(SMS_PROVIDER) private readonly smsProvider: ISmsProvider,
  ) {
    this.allowedCountryCodes = configService
      .getOrThrow<string>('SMS_ALLOWED_COUNTRY_CODES')
      .split(',')
      .map((c) => c.trim())
      .filter((c) => c.length > 0);
    this.smsDailyGlobalCap = configService.getOrThrow<number>('SMS_DAILY_GLOBAL_CAP');

    const nodeEnv = configService.get<string>('NODE_ENV');
    const dummyMode = configService.get<boolean>('DEV_AUTH_DUMMY_MODE') === true;
    const demoAllowed = configService.get<boolean>('ALLOW_DEMO_DEPLOYMENT') === true;
    const hasResend = Boolean(
      configService.get<string>('RESEND_API_KEY')?.trim() &&
      configService.get<string>('EMAIL_FROM')?.trim(),
    );
    this.fixedDevEmailOtp =
      (nodeEnv === NodeEnv.Development || demoAllowed) && dummyMode && !hasResend
        ? configService.get<string>('DEV_DUMMY_OTP_CODE')?.trim() || '123456'
        : null;
  }

  normalizeTarget(
    channel: OtpChannel,
    rawTarget: string,
  ): { target: string; countryCode?: string; nationalNumber?: string } {
    if (channel === OtpChannel.EMAIL) {
      const normalized = normalizeEmail(rawTarget);
      if (!normalized || !normalized.includes('@')) {
        throw new BadRequestException({
          code: 'INVALID_EMAIL',
          message: 'A valid email address is required.',
        });
      }
      return { target: normalized };
    }

    const parsed = parseAndValidatePhone(rawTarget, this.allowedCountryCodes);
    if (!parsed) {
      throw new BadRequestException({
        code: 'UNSUPPORTED_PHONE',
        message: `Phone number must be valid for supported country codes (${this.allowedCountryCodes.join(', ')}).`,
      });
    }
    return {
      target: parsed.e164,
      countryCode: parsed.countryCode,
      nationalNumber: parsed.nationalNumber,
    };
  }

  private throwTooManyRequests(code: string, message: string, retryAfterSeconds: number): never {
    throw new HttpException(
      {
        code,
        message,
        details: { retryAfterSeconds },
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }

  private async ensureNotLockedOut(
    channel: OtpChannel,
    targetHash: string,
    ipAddress: string,
  ): Promise<void> {
    const targetLockKey = `lock:otp:${channel}:${targetHash}`;
    const targetLocked = await this.redisService.get(targetLockKey);
    if (targetLocked) {
      const ttl = await this.redisService.getTtlSeconds(targetLockKey);
      this.throwTooManyRequests(
        'OTP_LOCKED_OUT',
        'Too many failed verification attempts. Please wait before trying again.',
        Math.max(1, ttl),
      );
    }

    const ipLockKey = `lock:otp:ip:${ipAddress}`;
    const ipLocked = await this.redisService.get(ipLockKey);
    if (ipLocked) {
      const ttl = await this.redisService.getTtlSeconds(ipLockKey);
      this.throwTooManyRequests(
        'OTP_IP_LOCKED_OUT',
        'Too many failed verification attempts from this network. Please try again later.',
        Math.max(1, ttl),
      );
    }
  }

  async issueOtp(input: IssueOtpInput): Promise<IssueOtpResult> {
    const normalized = this.normalizeTarget(input.channel, input.rawTarget);
    const targetHash = this.cryptoService.sha256Hex(normalized.target);
    const masked =
      input.channel === OtpChannel.EMAIL
        ? maskEmail(normalized.target)
        : maskPhone(normalized.target);

    await this.ensureNotLockedOut(input.channel, targetHash, input.context.ipAddress);

    // 1. Resend cooldown (60 seconds per channel + target + purpose)
    const cooldownKey = `cooldown:otp:${input.channel}:${input.purpose}:${targetHash}`;
    const remainingCooldown = await this.redisService.acquireCooldown(
      cooldownKey,
      RESEND_COOLDOWN_MS,
    );
    if (remainingCooldown > 0) {
      this.throwTooManyRequests(
        'OTP_RESEND_COOLDOWN',
        `Please wait ${remainingCooldown} seconds before requesting another code.`,
        remainingCooldown,
      );
    }

    // 2. Per-channel / per-identifier / per-device / per-IP / global SMS cap rate limits
    if (input.channel === OtpChannel.EMAIL) {
      const emailLimit = await this.redisService.consumeRateLimit(
        `rl:otp:send:email:${targetHash}`,
        EMAIL_MAX_PER_HOUR,
        HOUR_MS,
      );
      if (!emailLimit.allowed) {
        await this.auditService.log({
          actorUserId: input.userId ?? null,
          action: 'OTP_RATE_LIMIT_HIT',
          resource: 'auth_otps',
          afterData: { channel: 'EMAIL', scope: 'email', target: masked },
          ipAddress: input.context.ipAddress,
          userAgent: input.context.userAgent ?? null,
          requestId: input.context.requestId ?? null,
        });
        this.throwTooManyRequests(
          'EMAIL_OTP_RATE_LIMITED',
          'Email verification limit reached. Please try again later.',
          emailLimit.retryAfterSeconds,
        );
      }

      const ipLimit = await this.redisService.consumeRateLimit(
        `rl:otp:send:ip:email:${input.context.ipAddress}`,
        EMAIL_IP_MAX_PER_HOUR,
        HOUR_MS,
      );
      if (!ipLimit.allowed) {
        await this.auditService.log({
          actorUserId: input.userId ?? null,
          action: 'OTP_RATE_LIMIT_HIT',
          resource: 'auth_otps',
          afterData: { channel: 'EMAIL', scope: 'ip', target: masked },
          ipAddress: input.context.ipAddress,
          userAgent: input.context.userAgent ?? null,
          requestId: input.context.requestId ?? null,
        });
        this.throwTooManyRequests(
          'OTP_IP_RATE_LIMITED',
          'Too many email verification requests from this IP.',
          ipLimit.retryAfterSeconds,
        );
      }
    } else {
      const phoneLimit = await this.redisService.consumeRateLimit(
        `rl:otp:send:phone:${targetHash}`,
        PHONE_MAX_PER_HOUR,
        HOUR_MS,
      );
      if (!phoneLimit.allowed) {
        await this.auditService.log({
          actorUserId: input.userId ?? null,
          action: 'OTP_RATE_LIMIT_HIT',
          resource: 'auth_otps',
          afterData: { channel: 'PHONE', scope: 'phone', target: masked },
          ipAddress: input.context.ipAddress,
          userAgent: input.context.userAgent ?? null,
          requestId: input.context.requestId ?? null,
        });
        this.throwTooManyRequests(
          'PHONE_OTP_RATE_LIMITED',
          'SMS verification limit reached for this phone number.',
          phoneLimit.retryAfterSeconds,
        );
      }

      if (input.context.deviceId !== 'no-device-id') {
        const deviceLimit = await this.redisService.consumeRateLimit(
          `rl:otp:send:device:${this.cryptoService.sha256Hex(input.context.deviceId)}`,
          PHONE_DEVICE_MAX_PER_HOUR,
          HOUR_MS,
        );
        if (!deviceLimit.allowed) {
          await this.auditService.log({
            actorUserId: input.userId ?? null,
            action: 'OTP_RATE_LIMIT_HIT',
            resource: 'auth_otps',
            afterData: { channel: 'PHONE', scope: 'device', target: masked },
            ipAddress: input.context.ipAddress,
            userAgent: input.context.userAgent ?? null,
            requestId: input.context.requestId ?? null,
          });
          this.throwTooManyRequests(
            'OTP_DEVICE_RATE_LIMITED',
            'SMS verification limit reached for this device.',
            deviceLimit.retryAfterSeconds,
          );
        }
      }

      const ipLimit = await this.redisService.consumeRateLimit(
        `rl:otp:send:ip:phone:${input.context.ipAddress}`,
        PHONE_IP_MAX_PER_HOUR,
        HOUR_MS,
      );
      if (!ipLimit.allowed) {
        await this.auditService.log({
          actorUserId: input.userId ?? null,
          action: 'OTP_RATE_LIMIT_HIT',
          resource: 'auth_otps',
          afterData: { channel: 'PHONE', scope: 'ip', target: masked },
          ipAddress: input.context.ipAddress,
          userAgent: input.context.userAgent ?? null,
          requestId: input.context.requestId ?? null,
        });
        this.throwTooManyRequests(
          'OTP_IP_RATE_LIMITED',
          'Too many SMS verification requests from this network.',
          ipLimit.retryAfterSeconds,
        );
      }

      const utcDay = new Date().toISOString().slice(0, 10);
      const dailyGlobal = await this.redisService.consumeRateLimit(
        `rl:sms:global:${utcDay}`,
        this.smsDailyGlobalCap,
        DAY_TTL_SECONDS * 1000,
      );
      if (!dailyGlobal.allowed) {
        this.logger.error(`Global daily SMS cap (${this.smsDailyGlobalCap}) reached on ${utcDay}`);
        await this.auditService.log({
          actorUserId: input.userId ?? null,
          action: 'SMS_DAILY_GLOBAL_CAP_REACHED',
          resource: 'auth_otps',
          afterData: { utcDay, cap: this.smsDailyGlobalCap },
          ipAddress: input.context.ipAddress,
          userAgent: input.context.userAgent ?? null,
          requestId: input.context.requestId ?? null,
        });
        this.throwTooManyRequests(
          'SMS_GLOBAL_CAP_REACHED',
          'Daily SMS verification capacity has been reached. Please try email verification or try later.',
          dailyGlobal.retryAfterSeconds,
        );
      }
    }

    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

    if (input.channel === OtpChannel.EMAIL) {
      const code = this.fixedDevEmailOtp ?? this.cryptoService.generateNumericOtp(6);

      const createdOtp = await this.prismaService.db.$transaction(async (tx) => {
        await tx.authOtp.updateMany({
          where: {
            target: normalized.target,
            channel: OtpChannel.EMAIL,
            purpose: input.purpose,
            status: OtpStatus.PENDING,
          },
          data: { status: OtpStatus.SUPERSEDED },
        });

        const draft = await tx.authOtp.create({
          data: {
            userId: input.userId ?? null,
            channel: OtpChannel.EMAIL,
            purpose: input.purpose,
            target: normalized.target,
            status: OtpStatus.PENDING,
            maxAttempts: OTP_MAX_ATTEMPTS,
            expiresAt,
            ipAddress: input.context.ipAddress,
            deviceId: input.context.deviceId,
          },
        });

        const codeHmac = this.cryptoService.computeOtpHmac(
          draft.id,
          input.purpose,
          normalized.target,
          code,
        );

        return tx.authOtp.update({
          where: { id: draft.id },
          data: { codeHmac },
        });
      });

      const rendered = emailOtpTemplate.render({
        code,
        expiresInMinutes: OTP_EXPIRY_MINUTES,
        purposeLabel: purposeToLabel(input.purpose),
      });

      try {
        await this.emailProvider.sendEmail({
          to: normalized.target,
          subject: rendered.subject,
          html: rendered.html,
          text: rendered.text,
        });
      } catch (error) {
        // Clear resend cooldown if provider dispatch failed before sending
        await this.redisService.delete(cooldownKey);
        await this.prismaService.db.authOtp.update({
          where: { id: createdOtp.id },
          data: { status: OtpStatus.SUPERSEDED },
        });
        throw error;
      }

      return {
        otpId: createdOtp.id,
        channel: OtpChannel.EMAIL,
        maskedTarget: masked,
        expiresAt: expiresAt.toISOString(),
        resendCooldownSeconds: Math.ceil(RESEND_COOLDOWN_MS / 1000),
      };
    }

    // Phone OTP via Message Central VerifyNow
    let smsResult: { verificationId: string };
    try {
      smsResult = await this.smsProvider.sendOtp({
        countryCode: normalized.countryCode!,
        mobileNumber: normalized.nationalNumber!,
        otpLength: 6,
      });
    } catch (error) {
      await this.redisService.delete(cooldownKey);
      throw error;
    }

    const createdOtp = await this.prismaService.db.$transaction(async (tx) => {
      await tx.authOtp.updateMany({
        where: {
          target: normalized.target,
          channel: OtpChannel.PHONE,
          purpose: input.purpose,
          status: OtpStatus.PENDING,
        },
        data: { status: OtpStatus.SUPERSEDED },
      });

      return tx.authOtp.create({
        data: {
          userId: input.userId ?? null,
          channel: OtpChannel.PHONE,
          purpose: input.purpose,
          target: normalized.target,
          providerVerificationId: smsResult.verificationId,
          status: OtpStatus.PENDING,
          maxAttempts: OTP_MAX_ATTEMPTS,
          expiresAt,
          ipAddress: input.context.ipAddress,
          deviceId: input.context.deviceId,
        },
      });
    });

    return {
      otpId: createdOtp.id,
      channel: OtpChannel.PHONE,
      maskedTarget: masked,
      expiresAt: expiresAt.toISOString(),
      resendCooldownSeconds: Math.ceil(RESEND_COOLDOWN_MS / 1000),
    };
  }

  async verifyOtp(input: VerifyOtpInput): Promise<VerifiedOtpRecord> {
    const normalized = this.normalizeTarget(input.channel, input.rawTarget);
    const targetHash = this.cryptoService.sha256Hex(normalized.target);
    const now = new Date();

    await this.ensureNotLockedOut(input.channel, targetHash, input.context.ipAddress);

    // Find latest PENDING OTP for target + channel + purpose
    const candidate = await this.prismaService.db.authOtp.findFirst({
      where: {
        target: normalized.target,
        channel: input.channel,
        purpose: input.purpose,
        status: OtpStatus.PENDING,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!candidate) {
      throw new UnauthorizedException({
        code: 'OTP_INVALID_OR_EXPIRED',
        message: 'Invalid or expired verification code.',
      });
    }

    if (candidate.expiresAt <= now) {
      await this.prismaService.db.authOtp.updateMany({
        where: { id: candidate.id, status: OtpStatus.PENDING },
        data: { status: OtpStatus.EXPIRED },
      });
      throw new UnauthorizedException({
        code: 'OTP_EXPIRED',
        message: 'Verification code has expired. Please request a new code.',
      });
    }

    // Atomically claim one attempt only if still PENDING, unexpired, and below maxAttempts.
    const claimed = await this.prismaService.db.$transaction(async (tx) => {
      const updatedCount = await tx.authOtp.updateMany({
        where: {
          id: candidate.id,
          status: OtpStatus.PENDING,
          expiresAt: { gt: now },
          attemptCount: { lt: candidate.maxAttempts },
        },
        data: {
          attemptCount: { increment: 1 },
        },
      });

      if (updatedCount.count === 0) {
        return null;
      }

      return tx.authOtp.findUnique({ where: { id: candidate.id } });
    });

    if (!claimed) {
      throw new UnauthorizedException({
        code: 'OTP_EXHAUSTED',
        message: 'Verification code is no longer valid. Please request a new code.',
      });
    }

    let isMatch = false;
    if (input.channel === OtpChannel.EMAIL) {
      isMatch =
        claimed.codeHmac !== null &&
        this.cryptoService.verifyOtpHmac(
          claimed.codeHmac,
          claimed.id,
          input.purpose,
          normalized.target,
          input.code.trim(),
        );
    } else if (claimed.providerVerificationId) {
      const validation = await this.smsProvider.validateOtp({
        verificationId: claimed.providerVerificationId,
        code: input.code.trim(),
      });
      isMatch = validation.valid;
    }

    if (!isMatch) {
      if (claimed.attemptCount >= claimed.maxAttempts) {
        await this.prismaService.db.authOtp.updateMany({
          where: { id: claimed.id, status: OtpStatus.PENDING },
          data: { status: OtpStatus.EXHAUSTED },
        });
        await this.redisService.setWithTtl(
          `lock:otp:${input.channel}:${targetHash}`,
          '1',
          LOCKOUT_TTL_SECONDS,
        );
        await this.auditService.log({
          actorUserId: claimed.userId ?? null,
          action: 'OTP_ATTEMPTS_EXHAUSTED',
          resource: 'auth_otps',
          targetId: claimed.id,
          afterData: {
            channel: input.channel,
            purpose: input.purpose,
            attempts: claimed.attemptCount,
          },
          ipAddress: input.context.ipAddress,
          userAgent: input.context.userAgent ?? null,
          requestId: input.context.requestId ?? null,
        });
        throw new UnauthorizedException({
          code: 'OTP_MAX_ATTEMPTS_EXCEEDED',
          message:
            'Maximum verification attempts exceeded. Please wait 15 minutes and request a new code.',
        });
      }

      const failTargetCounter = await this.redisService.consumeRateLimit(
        `rl:otp:verify-fail:${input.channel}:${targetHash}`,
        VERIFY_FAIL_MAX_PER_30M,
        VERIFY_WINDOW_MS,
      );
      if (!failTargetCounter.allowed) {
        await this.redisService.setWithTtl(
          `lock:otp:${input.channel}:${targetHash}`,
          '1',
          LOCKOUT_TTL_SECONDS,
        );
      }

      const failIpCounter = await this.redisService.consumeRateLimit(
        `rl:otp:verify-fail:ip:${input.context.ipAddress}`,
        VERIFY_FAIL_MAX_PER_30M * 2,
        VERIFY_WINDOW_MS,
      );
      if (!failIpCounter.allowed) {
        await this.redisService.setWithTtl(
          `lock:otp:ip:${input.context.ipAddress}`,
          '1',
          LOCKOUT_TTL_SECONDS,
        );
      }

      throw new UnauthorizedException({
        code: 'OTP_INVALID',
        message: 'Invalid verification code.',
      });
    }

    // Atomically mark OTP as CONSUMED so concurrent requests cannot consume the same OTP twice.
    const consumed = await this.prismaService.db.authOtp.updateMany({
      where: {
        id: claimed.id,
        status: OtpStatus.PENDING,
      },
      data: {
        status: OtpStatus.CONSUMED,
        consumedAt: new Date(),
      },
    });

    if (consumed.count === 0) {
      throw new UnauthorizedException({
        code: 'OTP_ALREADY_USED',
        message: 'Verification code has already been used.',
      });
    }

    return {
      otpId: claimed.id,
      target: normalized.target,
      userId: claimed.userId,
    };
  }
}
