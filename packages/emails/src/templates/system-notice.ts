import { type EmailTemplateDefinition, escapeHtml } from '../types';

export interface SystemNoticePayload {
  title: string;
  message: string;
  platformName?: string;
}

/**
 * Minimal Phase 0 template structure verifying template rendering & escaping.
 * Transactional templates (OTP, verification, invoices) will be added in Phase 1+.
 */
export const systemNoticeTemplate: EmailTemplateDefinition<SystemNoticePayload> = {
  id: 'system-notice',
  render(payload) {
    const brand = payload.platformName ?? 'Maritime Recruitment Platform';
    const safeBrand = escapeHtml(brand);
    const safeTitle = escapeHtml(payload.title);
    const safeMessage = escapeHtml(payload.message);

    return {
      subject: `[${brand}] ${payload.title}`,
      html: [
        '<!doctype html>',
        '<html lang="en">',
        '<body>',
        `<main><h1>${safeTitle}</h1><p>${safeMessage}</p><footer>${safeBrand}</footer></main>`,
        '</body>',
        '</html>',
      ].join(''),
      text: `${payload.title}\n\n${payload.message}\n\n— ${brand}`,
    };
  },
};
