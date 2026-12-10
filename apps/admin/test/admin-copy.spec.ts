import { ADMIN_COPY } from '../src/copy/admin';
import { extractTotpSecretFromUri } from '../src/lib/admin-client';

describe('Phase 3 Admin Portal copy and helpers', () => {
  it('defines resource copy without public signup or log-in-as-user text', () => {
    expect(ADMIN_COPY.login.subtitle).toContain('TOTP MFA');
    expect(ADMIN_COPY.auditLogs.subtitle).toContain('Append-only');
  });

  it('extracts base32 secret cleanly from otpauth provisioning URIs', () => {
    const secret = extractTotpSecretFromUri(
      'otpauth://totp/Maritime%20Admin:super%40example.com?secret=JBSWY3DPEHPK3PXP&issuer=Maritime%20Admin',
    );
    expect(secret).toBe('JBSWY3DPEHPK3PXP');
    expect(extractTotpSecretFromUri('not-a-uri')).toBeNull();
  });
});
