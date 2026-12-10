import { type EmailTemplateDefinition, escapeHtml } from '../types';

export interface RecruiterInvitePayload {
  companyName: string;
  roleLabel: string;
  invitedByEmail: string;
  inviteUrl: string;
  expiresInHours: number;
  platformName?: string;
}

export const recruiterInviteTemplate: EmailTemplateDefinition<RecruiterInvitePayload> = {
  id: 'recruiter-invite-v1',
  render(payload) {
    const brand = payload.platformName ?? 'Maritime Recruitment Platform';
    const safeBrand = escapeHtml(brand);
    const safeCompany = escapeHtml(payload.companyName);
    const safeRole = escapeHtml(payload.roleLabel);
    const safeInviter = escapeHtml(payload.invitedByEmail);
    const safeUrl = escapeHtml(payload.inviteUrl);

    return {
      subject: `[${brand}] You are invited to join ${payload.companyName}`,
      html: [
        '<!doctype html>',
        '<html lang="en">',
        '<body style="font-family:Arial,sans-serif;background:#f8fafc;color:#0f172a;padding:24px;">',
        '<main style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:24px;">',
        `<p style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#0b2545;font-weight:700;margin:0 0 12px;">${safeBrand}</p>`,
        `<h1 style="font-size:20px;margin:0 0 12px;">Join ${safeCompany} on ${safeBrand}</h1>`,
        `<p style="font-size:14px;line-height:1.5;color:#475569;margin:0 0 12px;"><strong>${safeInviter}</strong> invited you to join <strong>${safeCompany}</strong> as <strong>${safeRole}</strong>.</p>`,
        `<p style="margin:0 0 16px;"><a href="${safeUrl}" style="display:inline-block;background:#0b2545;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 18px;border-radius:8px;">Accept Company Invitation</a></p>`,
        `<p style="font-size:12px;color:#64748b;word-break:break-all;margin:0 0 12px;">Or copy this link: ${safeUrl}</p>`,
        `<p style="font-size:12px;color:#64748b;margin:0;">This invitation expires in ${payload.expiresInHours} hours.</p>`,
        '</main>',
        '</body>',
        '</html>',
      ].join(''),
      text: `${brand} Company Invitation\n\n${payload.invitedByEmail} invited you to join ${payload.companyName} as ${payload.roleLabel}.\nAccept invitation (expires in ${payload.expiresInHours} hours): ${payload.inviteUrl}`,
    };
  },
};
