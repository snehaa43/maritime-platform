import { type EmailTemplateDefinition, escapeHtml } from '../types';

export interface AdminInvitePayload {
  inviteUrl: string;
  roleLabel: string;
  invitedByEmail: string;
  expiresInHours: number;
  platformName?: string;
}

export const adminInviteTemplate: EmailTemplateDefinition<AdminInvitePayload> = {
  id: 'admin-invite-v1',
  render(payload) {
    const brand = payload.platformName ?? 'Maritime Recruitment Platform';
    const safeBrand = escapeHtml(brand);
    const safeRole = escapeHtml(payload.roleLabel);
    const safeInviter = escapeHtml(payload.invitedByEmail);
    const safeUrl = escapeHtml(payload.inviteUrl);

    return {
      subject: `[${brand}] Admin portal invitation (${payload.roleLabel})`,
      html: [
        '<!doctype html>',
        '<html lang="en">',
        '<body style="font-family:Arial,sans-serif;background:#f8fafc;color:#0f172a;padding:24px;">',
        '<main style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:24px;">',
        `<p style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#0b1f3a;font-weight:700;margin:0 0 12px;">${safeBrand} Admin</p>`,
        '<h1 style="font-size:20px;margin:0 0 12px;">You have been invited as an administrator</h1>',
        `<p style="font-size:14px;line-height:1.5;color:#475569;margin:0 0 12px;"><strong>${safeInviter}</strong> invited you with role <strong>${safeRole}</strong>.</p>`,
        '<p style="font-size:14px;line-height:1.5;color:#475569;margin:0 0 16px;">Use the link below to set your password. TOTP multi-factor authentication will be required on your first sign-in.</p>',
        `<p style="margin:0 0 16px;"><a href="${safeUrl}" style="display:inline-block;background:#0b1f3a;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 18px;border-radius:8px;">Accept Admin Invitation</a></p>`,
        `<p style="font-size:12px;color:#64748b;word-break:break-all;margin:0 0 12px;">Or copy this link: ${safeUrl}</p>`,
        `<p style="font-size:12px;color:#64748b;margin:0;">This invitation expires in ${payload.expiresInHours} hours.</p>`,
        '</main>',
        '</body>',
        '</html>',
      ].join(''),
      text: `${brand} Admin Invitation\n\n${payload.invitedByEmail} invited you as ${payload.roleLabel}.\nAccept invitation (expires in ${payload.expiresInHours} hours): ${payload.inviteUrl}`,
    };
  },
};
