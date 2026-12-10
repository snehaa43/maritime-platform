import { type EmailTemplateDefinition, escapeHtml } from '../types';

export interface EmailOtpPayload {
  code: string;
  expiresInMinutes: number;
  purposeLabel: string;
  platformName?: string;
}

export const emailOtpTemplate: EmailTemplateDefinition<EmailOtpPayload> = {
  id: 'email-otp-v1',
  render(payload) {
    const brand = payload.platformName ?? 'Maritime Recruitment Platform';
    const safeBrand = escapeHtml(brand);
    const safeCode = escapeHtml(payload.code);
    const safePurpose = escapeHtml(payload.purposeLabel);

    return {
      subject: `${payload.code} is your ${brand} verification code`,
      html: [
        '<!doctype html>',
        '<html lang="en">',
        '<body style="font-family:Arial,sans-serif;background:#f8fafc;color:#0f172a;padding:24px;">',
        '<main style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:24px;">',
        `<p style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#0b1f3a;font-weight:700;margin:0 0 12px;">${safeBrand}</p>`,
        `<h1 style="font-size:20px;margin:0 0 12px;">Verification Code (${safePurpose})</h1>`,
        '<p style="font-size:14px;line-height:1.5;color:#475569;margin:0 0 16px;">Enter the 6-digit verification code below to continue. Never share this code with anyone.</p>',
        `<div style="font-size:28px;font-weight:700;letter-spacing:0.22em;background:#0b1f3a;color:#ffffff;padding:14px 20px;border-radius:8px;text-align:center;margin:0 0 16px;">${safeCode}</div>`,
        `<p style="font-size:13px;color:#64748b;margin:0;">This code expires in ${payload.expiresInMinutes} minutes. If you did not request it, you can ignore this email.</p>`,
        '</main>',
        '</body>',
        '</html>',
      ].join(''),
      text: `${brand} — Verification Code (${payload.purposeLabel})\n\nYour code: ${payload.code}\n\nThis code expires in ${payload.expiresInMinutes} minutes. Never share this code with anyone.`,
    };
  },
};
