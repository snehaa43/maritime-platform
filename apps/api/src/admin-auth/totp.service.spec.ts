import * as OTPAuth from 'otpauth';
import { TotpService } from './totp.service';

describe('TotpService', () => {
  const service = new TotpService();

  it('generates otpauth URI, validates current TOTP code, and rejects wrong code', () => {
    const { base32Secret, otpauthUri } = service.generateSecret('super@maritime.example');
    expect(otpauthUri).toContain('otpauth://totp/');
    expect(otpauthUri).toContain('super%40maritime.example');

    const token = new OTPAuth.TOTP({
      algorithm: 'SHA1',
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(base32Secret),
    }).generate();

    expect(service.verifyCode(base32Secret, token)).toBe(true);
    expect(service.verifyCode(base32Secret, '000000')).toBe(false);
  });

  it('generates formatted recovery codes', () => {
    const codes = service.generateRecoveryCodes(8);
    expect(codes).toHaveLength(8);
    for (const code of codes) {
      expect(code).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    }
  });
});
