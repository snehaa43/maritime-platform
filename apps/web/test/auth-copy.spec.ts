import { AUTH_COPY } from '../src/copy/auth';

describe('AUTH_COPY resource file', () => {
  it('defines copy for hero, landing, registration, OTP entry, login, and account views', () => {
    expect(AUTH_COPY.hero.headlineAccent).toBe('Real feedback.');
    expect(AUTH_COPY.register.passwordHint).toContain('Minimum 6 characters');
    expect(AUTH_COPY.register.phoneHint).toContain('+91');
    expect(AUTH_COPY.verifyOtp.codeHint).toContain('5 minutes');
    expect(AUTH_COPY.login.recoveryNote).toContain('support');
  });
});
