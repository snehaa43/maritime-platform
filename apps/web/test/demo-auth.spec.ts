import { normalizeEmail, parseAndValidatePhone } from '@maritime/validation';
import {
  DEMO_DEV_OTP_CODE,
  DEMO_LOGIN_PRESETS,
  createDummySignupValues,
  getPostAuthRoute,
} from '../src/lib/demo-auth';

describe('demo-auth presets', () => {
  it('provides a single OTP-only demo account (marine@example.com / 123456)', () => {
    expect(DEMO_DEV_OTP_CODE).toBe('123456');
    const presets = Object.values(DEMO_LOGIN_PRESETS);
    expect(presets).toHaveLength(1);
    expect(presets[0]).toEqual({
      id: 'marine',
      email: 'marine@example.com',
      otpCode: '123456',
    });
    expect(normalizeEmail(presets[0]!.email)).toBe('marine@example.com');
  });

  it('generates valid unique OTP signup values without passwords', () => {
    const applicant = createDummySignupValues('APPLICANT', '424242');
    const recruiter = createDummySignupValues('RECRUITER', '535353');

    expect(applicant.email).toBe('cadet.new.424242@example.com');
    expect(parseAndValidatePhone(applicant.phone, ['91'])?.e164).toBe('+919876424242');
    expect('password' in applicant).toBe(false);

    expect(recruiter.email).toBe('recruiter.new.535353@example.com');
    expect(parseAndValidatePhone(recruiter.phone, ['91'])?.e164).toBe('+919876535353');
    expect('password' in recruiter).toBe(false);
  });

  it('routes verified users to their respective portal page by role and auth purpose', () => {
    expect(getPostAuthRoute('APPLICANT', 'register')).toBe('/profile');
    expect(getPostAuthRoute('APPLICANT', 'login')).toBe('/profile');
    expect(getPostAuthRoute('RECRUITER', 'register')).toBe('/company');
    expect(getPostAuthRoute('COMPANY_ADMIN', 'login')).toBe('/company');
  });
});
