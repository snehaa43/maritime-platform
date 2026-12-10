import { adminInviteTemplate, emailOtpTemplate } from '../index';

describe('Phase 1 email templates', () => {
  it('renders emailOtpTemplate with 6-digit code and expiry', () => {
    const result = emailOtpTemplate.render({
      code: '482910',
      expiresInMinutes: 5,
      purposeLabel: 'Registration',
    });

    expect(result.subject).toContain('482910');
    expect(result.html).toContain('482910');
    expect(result.html).toContain('5 minutes');
    expect(result.text).toContain('482910');
  });

  it('renders adminInviteTemplate with escaped URL and role', () => {
    const result = adminInviteTemplate.render({
      inviteUrl: 'https://admin.example.com/accept?token=abc&x=1',
      roleLabel: 'Verification Officer',
      invitedByEmail: 'super@maritime.example',
      expiresInHours: 24,
    });

    expect(result.subject).toContain('Verification Officer');
    expect(result.html).toContain('https://admin.example.com/accept?token=abc&amp;x=1');
    expect(result.text).toContain('https://admin.example.com/accept?token=abc&x=1');
  });
});
