import { normalizeEmail } from '@maritime/validation';
import { DEMO_DEV_OTP_CODE, DEMO_LOGIN_PRESETS, getPostAuthRoute } from '../src/lib/demo-auth';

describe('demo-auth presets', () => {
  it('provides a single demo account (maritime@example.com / 123456)', () => {
    expect(DEMO_DEV_OTP_CODE).toBe('123456');
    const presets = Object.values(DEMO_LOGIN_PRESETS);
    expect(presets).toHaveLength(1);
    expect(presets[0]).toEqual({
      id: 'maritime',
      email: 'maritime@example.com',
      otpCode: '123456',
    });
    expect(normalizeEmail(presets[0]!.email)).toBe('maritime@example.com');
  });

  it('routes verified users to their respective portal page by role', () => {
    expect(getPostAuthRoute('APPLICANT', 'register')).toBe('/profile');
    expect(getPostAuthRoute('APPLICANT', 'login')).toBe('/profile');
    expect(getPostAuthRoute('RECRUITER', 'register')).toBe('/company');
    expect(getPostAuthRoute('COMPANY_ADMIN', 'login')).toBe('/company');
  });
});
