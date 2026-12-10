import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RedisService } from '../../redis/redis.service';
import {
  type ISmsProvider,
  type SendSmsOtpInput,
  type SendSmsOtpResult,
  type ValidateSmsOtpInput,
  type ValidateSmsOtpResult,
} from './sms-provider.interface';

const BASE_URL = 'https://cpaas.messagecentral.com';
const TOKEN_CACHE_KEY = 'provider:message_central:auth_token';
const TOKEN_LOCK_KEY = 'provider:message_central:auth_token_lock';
const TOKEN_TTL_SECONDS = 25 * 60; // Refresh comfortably inside provider token lifetime

interface MessageCentralTokenResponse {
  status?: number;
  token?: string;
  message?: string;
}

interface MessageCentralSendResponse {
  responseCode?: number;
  message?: string;
  data?: {
    verificationId?: string;
    mobileNumber?: string;
    responseCode?: string;
  };
}

interface MessageCentralValidateResponse {
  responseCode?: number;
  message?: string;
  data?: {
    verificationId?: string;
    verificationStatus?: string;
    errorMessage?: string;
  };
}

@Injectable()
export class MessageCentralSmsProvider implements ISmsProvider {
  private readonly logger = new Logger(MessageCentralSmsProvider.name);
  private readonly customerId: string | undefined;
  private readonly key: string | undefined;

  constructor(
    configService: ConfigService,
    private readonly redisService: RedisService,
  ) {
    this.customerId = configService.get<string>('MESSAGE_CENTRAL_CUSTOMER_ID')?.trim() || undefined;
    this.key = configService.get<string>('MESSAGE_CENTRAL_KEY')?.trim() || undefined;
  }

  private assertConfigured(): { customerId: string; key: string } {
    if (!this.customerId || !this.key) {
      throw new ServiceUnavailableException({
        code: 'SMS_PROVIDER_NOT_CONFIGURED',
        message:
          'Message Central VerifyNow is not configured (missing MESSAGE_CENTRAL_CUSTOMER_ID or MESSAGE_CENTRAL_KEY).',
      });
    }
    return { customerId: this.customerId, key: this.key };
  }

  private async getAuthToken(forceRefresh = false): Promise<string> {
    const { customerId, key } = this.assertConfigured();

    if (!forceRefresh) {
      const cached = await this.redisService.get(TOKEN_CACHE_KEY);
      if (cached) {
        return cached;
      }
    }

    const acquired = await this.redisService.acquireLock(TOKEN_LOCK_KEY, 10_000);
    if (!acquired && !forceRefresh) {
      // Brief wait if another request is already refreshing the token
      await new Promise((resolve) => setTimeout(resolve, 250));
      const retried = await this.redisService.get(TOKEN_CACHE_KEY);
      if (retried) {
        return retried;
      }
    }

    try {
      const url = new URL(`${BASE_URL}/auth/v1/authentication/token`);
      url.searchParams.set('customerId', customerId);
      url.searchParams.set('key', key);
      url.searchParams.set('scope', 'NEW');

      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });

      if (!response.ok) {
        throw new ServiceUnavailableException({
          code: 'SMS_PROVIDER_AUTH_FAILED',
          message: `Message Central authentication failed with status ${response.status}`,
        });
      }

      const payload = (await response.json()) as MessageCentralTokenResponse;
      if (!payload.token) {
        throw new ServiceUnavailableException({
          code: 'SMS_PROVIDER_AUTH_FAILED',
          message: payload.message ?? 'Message Central token missing from response.',
        });
      }

      await this.redisService.setWithTtl(TOKEN_CACHE_KEY, payload.token, TOKEN_TTL_SECONDS);
      return payload.token;
    } finally {
      if (acquired) {
        await this.redisService.delete(TOKEN_LOCK_KEY);
      }
    }
  }

  async sendOtp(input: SendSmsOtpInput): Promise<SendSmsOtpResult> {
    const { customerId } = this.assertConfigured();
    let authToken = await this.getAuthToken(false);

    const buildUrl = (): string => {
      const url = new URL(`${BASE_URL}/verification/v3/send`);
      url.searchParams.set('customerId', customerId);
      url.searchParams.set('countryCode', input.countryCode);
      url.searchParams.set('mobileNumber', input.mobileNumber);
      url.searchParams.set('flowType', 'SMS');
      url.searchParams.set('type', 'OTP');
      url.searchParams.set('otpLength', String(input.otpLength));
      return url.toString();
    };

    let response = await fetch(buildUrl(), {
      method: 'POST',
      headers: {
        authToken,
        Accept: 'application/json',
      },
    });

    // Refresh provider token once if cached token was invalidated early
    if (response.status === 401) {
      this.logger.warn('Message Central authToken expired; refreshing token');
      authToken = await this.getAuthToken(true);
      response = await fetch(buildUrl(), {
        method: 'POST',
        headers: {
          authToken,
          Accept: 'application/json',
        },
      });
    }

    if (!response.ok) {
      throw new ServiceUnavailableException({
        code: 'SMS_DELIVERY_FAILED',
        message: `Message Central send failed with status ${response.status}`,
      });
    }

    const payload = (await response.json()) as MessageCentralSendResponse;
    const verificationId = payload.data?.verificationId;
    if (!verificationId) {
      throw new ServiceUnavailableException({
        code: 'SMS_DELIVERY_FAILED',
        message: payload.message ?? 'Message Central did not return a verificationId.',
      });
    }

    return { verificationId };
  }

  async validateOtp(input: ValidateSmsOtpInput): Promise<ValidateSmsOtpResult> {
    this.assertConfigured();
    let authToken = await this.getAuthToken(false);

    const buildUrl = (): string => {
      const url = new URL(`${BASE_URL}/verification/v3/validateOtp`);
      url.searchParams.set('verificationId', input.verificationId);
      url.searchParams.set('code', input.code);
      return url.toString();
    };

    let response = await fetch(buildUrl(), {
      method: 'GET',
      headers: {
        authToken,
        Accept: 'application/json',
      },
    });

    if (response.status === 401) {
      authToken = await this.getAuthToken(true);
      response = await fetch(buildUrl(), {
        method: 'GET',
        headers: {
          authToken,
          Accept: 'application/json',
        },
      });
    }

    if (!response.ok) {
      if (response.status >= 400 && response.status < 500) {
        return {
          valid: false,
          providerStatus: `HTTP_${response.status}`,
        };
      }
      throw new ServiceUnavailableException({
        code: 'SMS_VALIDATION_FAILED',
        message: `Message Central validation failed with status ${response.status}`,
      });
    }

    const payload = (await response.json()) as MessageCentralValidateResponse;
    const status = payload.data?.verificationStatus ?? payload.message ?? 'UNKNOWN';
    return {
      valid: payload.responseCode === 200 && status === 'VERIFICATION_COMPLETED',
      providerStatus: status,
    };
  }
}
