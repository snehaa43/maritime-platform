import { randomUUID } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import {
  type IEmailProvider,
  type SendEmailInput,
  type SendEmailResult,
} from './email-provider.interface';

/**
 * Local development dummy email provider used only when NODE_ENV=development,
 * DEV_AUTH_DUMMY_MODE=true, and Resend credentials are not configured yet.
 */
@Injectable()
export class DevDummyEmailProvider implements IEmailProvider {
  private readonly logger = new Logger(DevDummyEmailProvider.name);

  sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
    const messageId = `dev-email-${randomUUID()}`;
    const otpMatch = input.text.match(/\b(\d{6})\b/);
    const otpCode = otpMatch?.[1] ?? 'none';

    this.logger.log(
      `[DEV DUMMY EMAIL] to=${input.to} subject="${input.subject}" otp=${otpCode} messageId=${messageId}`,
    );

    return Promise.resolve({ messageId });
  }
}
