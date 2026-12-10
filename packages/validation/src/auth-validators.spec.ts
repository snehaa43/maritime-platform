import { isPasswordCompliant, normalizeEmail, parseAndValidatePhone } from './auth-validators';

describe('auth validators', () => {
  describe('isPasswordCompliant', () => {
    it('accepts >= 6 chars with uppercase and special char', () => {
      expect(isPasswordCompliant('Sea@12')).toBe(true);
      expect(isPasswordCompliant('Maritime#2026')).toBe(true);
    });

    it('rejects passwords missing length, uppercase, or special char', () => {
      expect(isPasswordCompliant('Se@1')).toBe(false);
      expect(isPasswordCompliant('sea@123')).toBe(false);
      expect(isPasswordCompliant('Seafarer1')).toBe(false);
    });
  });

  describe('parseAndValidatePhone', () => {
    it('normalizes supported +91 and 10-digit Indian numbers', () => {
      expect(parseAndValidatePhone('+91 98765-43210', ['91'])).toEqual({
        e164: '+919876543210',
        countryCode: '91',
        nationalNumber: '9876543210',
      });
      expect(parseAndValidatePhone('9876543210', ['91'])).toEqual({
        e164: '+919876543210',
        countryCode: '91',
        nationalNumber: '9876543210',
      });
    });

    it('rejects unsupported countries or malformed numbers', () => {
      expect(parseAndValidatePhone('+14155551234', ['91'])).toBeNull();
      expect(parseAndValidatePhone('+911234567890', ['91'])).toBeNull();
      expect(parseAndValidatePhone('not-a-phone', ['91'])).toBeNull();
    });
  });

  describe('normalizeEmail', () => {
    it('trims and lowercases email addresses', () => {
      expect(normalizeEmail('  Captain.Hook@Ocean.IO ')).toBe('captain.hook@ocean.io');
    });
  });
});
