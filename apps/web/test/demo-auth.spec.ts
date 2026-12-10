import { isPasswordCompliant, normalizeEmail, parseAndValidatePhone } from '@maritime/validation';
import {
  DEMO_DEV_OTP_CODE,
  DEMO_LOGIN_PRESETS,
  createDummySignupValues,
  getPostAuthRoute,
} from '../src/lib/demo-auth';

describe('demo-auth presets', () => {
  it('provides policy-compliant dummy login credentials and +91 phone numbers', () => {
    expect(DEMO_DEV_OTP_CODE).toMatch(/^\d{6}$/);

    for (const preset of Object.values(DEMO_LOGIN_PRESETS)) {
      expect(normalizeEmail(preset.email)).toBe(preset.email);
      if (preset.phone) {
        const parsed = parseAndValidatePhone(preset.phone, ['91']);
        expect(parsed?.e164).toBe(preset.phone);
      }
      if (preset.password) {
        expect(isPasswordCompliant(preset.password)).toBe(true);
      }
    }
  });

  it('generates valid unique dummy signup values for applicants and recruiters', () => {
    const applicant = createDummySignupValues('APPLICANT', '424242');
    const recruiter = createDummySignupValues('RECRUITER', '535353');

    expect(applicant.email).toBe('cadet.new.424242@example.com');
    expect(parseAndValidatePhone(applicant.phone, ['91'])?.e164).toBe('+919876424242');
    expect(isPasswordCompliant(applicant.password)).toBe(true);

    expect(recruiter.email).toBe('recruiter.new.535353@example.com');
    expect(parseAndValidatePhone(recruiter.phone, ['91'])?.e164).toBe('+919876535353');
    expect(isPasswordCompliant(recruiter.password)).toBe(true);
  });

  it('routes verified users to their respective portal page by role and auth purpose', () => {
    expect(getPostAuthRoute('APPLICANT', 'register')).toBe('/profile');
    expect(getPostAuthRoute('APPLICANT', 'login')).toBe('/profile');
    expect(getPostAuthRoute('RECRUITER', 'register')).toBe('/company');
    expect(getPostAuthRoute('COMPANY_ADMIN', 'login')).toBe('/company');
  });
});
