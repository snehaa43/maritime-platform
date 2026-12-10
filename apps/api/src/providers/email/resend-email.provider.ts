import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
import {
  type IEmailProvider,
  type SendEmailInput,
  type SendEmailResult,
} from './email-provider.interface';

const RETRY_DELAYS_MS = [250, 750] as const;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

@Injectable()
export class ResendEmailProvider implements IEmailProvider {
  private readonly logger = new Logger(ResendEmailProvider.name);
  private readonly apiKey: string | undefined;
  private readonly fromAddress: string | undefined;

  constructor(configService: ConfigService) {
    this.apiKey = configService.get<string>('RESEND_API_KEY')?.trim() || undefined;
    this.fromAddress = configService.get<string>('EMAIL_FROM')?.trim() || undefined;
  }

  async sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
    if (!this.apiKey || !this.fromAddress) {
      throw new ServiceUnavailableException({
        code: 'EMAIL_PROVIDER_NOT_CONFIGURED',
        message: 'Resend email provider is not configured (missing RESEND_API_KEY or EMAIL_FROM).',
      });
    }

    const resend = new Resend(this.apiKey);
    let lastError: unknown;

    for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt += 1) {
      try {
        const { data, error } = await resend.emails.send({
          from: this.fromAddress,
          to: [input.to],
          subject: input.subject,
          html: input.html,
          text: input.text,
        });

        if (!error && data?.id) {
          return { messageId: data.id };
        }

        const statusCode = (error as { statusCode?: number } | null)?.statusCode;
        // Never retry deterministic 4xx provider errors
        if (statusCode !== undefined && statusCode >= 400 && statusCode < 500) {
          throw new ServiceUnavailableException({
            code: 'EMAIL_DELIVERY_REJECTED',
            message: error?.message ?? 'Email delivery rejected by Resend.',
          });
        }

        lastError = error;
      } catch (err: unknown) {
        if (err instanceof ServiceUnavailableException) {
          throw err;
        }
        lastError = err;
      }

      const backoffMs = RETRY_DELAYS_MS[attempt];
      if (backoffMs !== undefined) {
        this.logger.warn(
          `Transient Resend error (attempt ${attempt + 1}); retrying in ${backoffMs}ms`,
        );
        await delay(backoffMs);
      }
    }

    this.logger.error('Resend delivery failed after retries', lastError);
    throw new ServiceUnavailableException({
      code: 'EMAIL_DELIVERY_FAILED',
      message: 'Unable to deliver verification email at this time.',
    });
  }
}
