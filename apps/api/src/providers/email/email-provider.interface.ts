export const EMAIL_PROVIDER = Symbol('EMAIL_PROVIDER');

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface SendEmailResult {
  messageId: string;
}

export interface IEmailProvider {
  sendEmail(input: SendEmailInput): Promise<SendEmailResult>;
}
