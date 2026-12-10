import { randomInt, randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import {
  type ISmsProvider,
  type SendSmsOtpInput,
  type SendSmsOtpResult,
  type ValidateSmsOtpInput,
  type ValidateSmsOtpResult,
} from './sms-provider.interface';

export interface RecordedSmsOtp {
  verificationId: string;
  e164Phone: string;
  code: string;
  createdAt: Date;
}

/**
 * In-memory SMS VerifyNow simulator used exclusively in automated test suites.
 */
@Injectable()
export class FakeSmsProvider implements ISmsProvider {
  private readonly records = new Map<string, RecordedSmsOtp>();
  public sendCount = 0;

  sendOtp(input: SendSmsOtpInput): Promise<SendSmsOtpResult> {
    this.sendCount += 1;
    const verificationId = `fake-mc-${randomUUID()}`;
    const min = 10 ** (input.otpLength - 1);
    const max = 10 ** input.otpLength;
    const code = String(randomInt(min, max));

    this.records.set(verificationId, {
      verificationId,
      e164Phone: `+${input.countryCode}${input.mobileNumber}`,
      code,
      createdAt: new Date(),
    });

    return Promise.resolve({ verificationId });
  }

  validateOtp(input: ValidateSmsOtpInput): Promise<ValidateSmsOtpResult> {
    const entry = this.records.get(input.verificationId);
    if (!entry) {
      return Promise.resolve({ valid: false, providerStatus: 'VERIFICATION_NOT_FOUND' });
    }
    if (entry.code !== input.code) {
      return Promise.resolve({ valid: false, providerStatus: 'INVALID_OTP' });
    }
    return Promise.resolve({ valid: true, providerStatus: 'VERIFICATION_COMPLETED' });
  }

  getCodeByVerificationId(verificationId: string): string | null {
    return this.records.get(verificationId)?.code ?? null;
  }

  getLastCodeFor(e164Phone: string): string | null {
    const entries = [...this.records.values()].reverse();
    return entries.find((item) => item.e164Phone === e164Phone)?.code ?? null;
  }

  clear(): void {
    this.records.clear();
    this.sendCount = 0;
  }
}
