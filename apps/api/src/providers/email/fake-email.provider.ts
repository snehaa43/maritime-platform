import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import {
  type IEmailProvider,
  type SendEmailInput,
  type SendEmailResult,
} from './email-provider.interface';

export interface RecordedEmail extends SendEmailInput {
  messageId: string;
  sentAt: Date;
}

/**
 * In-memory email provider used exclusively in automated test suites.
 */
@Injectable()
export class FakeEmailProvider implements IEmailProvider {
  public readonly sentEmails: RecordedEmail[] = [];

  sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
    const messageId = `fake-email-${randomUUID()}`;
    this.sentEmails.push({
      ...input,
      messageId,
      sentAt: new Date(),
    });
    return Promise.resolve({ messageId });
  }

  getLastOtpFor(email: string): string | null {
    const normalized = email.trim().toLowerCase();
    const match = [...this.sentEmails].reverse().find((e) => e.to.toLowerCase() === normalized);
    if (!match) return null;
    const codeMatch = match.text.match(/\b(\d{6})\b/);
    return codeMatch?.[1] ?? null;
  }

  clear(): void {
    this.sentEmails.length = 0;
  }
}
