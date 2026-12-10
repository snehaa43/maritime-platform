import { randomUUID } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RedisService } from '../../redis/redis.service';
import {
  type ISmsProvider,
  type SendSmsOtpInput,
  type SendSmsOtpResult,
  type ValidateSmsOtpInput,
  type ValidateSmsOtpResult,
} from './sms-provider.interface';

const DEV_SMS_TTL_SECONDS = 5 * 60;
const DEFAULT_DEV_DUMMY_OTP = '123456';

/**
 * Local development dummy SMS provider used only when NODE_ENV=development,
 * DEV_AUTH_DUMMY_MODE=true, and Message Central credentials are not configured yet.
 */
@Injectable()
export class DevDummySmsProvider implements ISmsProvider {
  private readonly logger = new Logger(DevDummySmsProvider.name);
  private readonly dummyCode: string;

  constructor(
    configService: ConfigService,
    private readonly redisService: RedisService,
  ) {
    this.dummyCode =
      configService.get<string>('DEV_DUMMY_OTP_CODE')?.trim() || DEFAULT_DEV_DUMMY_OTP;
  }

  private redisKey(verificationId: string): string {
    return `dev:dummy_sms:${verificationId}`;
  }

  async sendOtp(input: SendSmsOtpInput): Promise<SendSmsOtpResult> {
    const verificationId = `dev-mc-${randomUUID()}`;
    const code = this.dummyCode.slice(0, input.otpLength).padEnd(input.otpLength, '0');

    await this.redisService.setWithTtl(this.redisKey(verificationId), code, DEV_SMS_TTL_SECONDS);

    this.logger.log(
      `[DEV DUMMY SMS] to=+${input.countryCode}${input.mobileNumber} otp=${code} verificationId=${verificationId}`,
    );

    return { verificationId };
  }

  async validateOtp(input: ValidateSmsOtpInput): Promise<ValidateSmsOtpResult> {
    const key = this.redisKey(input.verificationId);
    const storedCode = await this.redisService.get(key);
    if (!storedCode) {
      return {
        valid: false,
        providerStatus: 'EXPIRED_OR_NOT_FOUND',
      };
    }

    if (storedCode !== input.code.trim()) {
      return {
        valid: false,
        providerStatus: 'INVALID_OTP',
      };
    }

    await this.redisService.delete(key);
    return {
      valid: true,
      providerStatus: 'VERIFICATION_COMPLETED',
    };
  }
}
