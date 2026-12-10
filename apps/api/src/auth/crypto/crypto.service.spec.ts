import { type ConfigService } from '@nestjs/config';
import { CryptoService } from './crypto.service';

describe('CryptoService', () => {
  const configMock = {
    getOrThrow: (key: string) => {
      if (key === 'OTP_HMAC_SECRET') return 'a'.repeat(64);
      if (key === 'TOTP_ENCRYPTION_KEY') return 'b'.repeat(64);
      throw new Error(`Unexpected key ${key}`);
    },
  } as unknown as ConfigService;

  const service = new CryptoService(configMock);

  it('hashes and verifies passwords with Argon2id', async () => {
    const hash = await service.hashPassword('Maritime@2026');
    expect(hash).toMatch(/^\$argon2id\$/);
    await expect(service.verifyPassword(hash, 'Maritime@2026')).resolves.toBe(true);
    await expect(service.verifyPassword(hash, 'Wrong@2026')).resolves.toBe(false);
  });

  it('computes and timing-safe verifies keyed HMAC OTPs', () => {
    const hmac = service.computeOtpHmac('otp-1', 'REGISTER', 'user@example.com', '482910');
    expect(service.verifyOtpHmac(hmac, 'otp-1', 'REGISTER', 'user@example.com', '482910')).toBe(
      true,
    );
    expect(service.verifyOtpHmac(hmac, 'otp-1', 'REGISTER', 'user@example.com', '482911')).toBe(
      false,
    );
    expect(service.verifyOtpHmac(hmac, 'otp-2', 'REGISTER', 'user@example.com', '482910')).toBe(
      false,
    );
  });

  it('encrypts and decrypts TOTP secrets using AES-256-GCM', () => {
    const secret = 'JBSWY3DPEHPK3PXP';
    const encrypted = service.encryptTotpSecret(secret);
    expect(encrypted).not.toContain(secret);
    expect(service.decryptTotpSecret(encrypted)).toBe(secret);
  });
});
