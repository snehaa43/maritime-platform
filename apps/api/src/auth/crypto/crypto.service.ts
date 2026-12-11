import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class CryptoService {
  private readonly otpHmacSecret: string;
  private readonly totpKey: Buffer;

  constructor(configService: ConfigService) {
    this.otpHmacSecret = configService.getOrThrow<string>('OTP_HMAC_SECRET');
    const hexKey = configService.getOrThrow<string>('TOTP_ENCRYPTION_KEY');
    this.totpKey = Buffer.from(hexKey, 'hex');
    if (this.totpKey.length !== 32) {
      throw new Error('TOTP_ENCRYPTION_KEY must decode to exactly 32 bytes (64 hex chars).');
    }
  }

  async hashPassword(password: string): Promise<string> {
    const argon2 = (await import('argon2')).default;
    return argon2.hash(password, { type: argon2.argon2id });
  }

  async verifyPassword(hash: string, password: string): Promise<boolean> {
    try {
      const argon2 = (await import('argon2')).default;
      return await argon2.verify(hash, password);
    } catch {
      return false;
    }
  }

  generateNumericOtp(length = 6): string {
    const min = 10 ** (length - 1);
    const max = 10 ** length;
    return String(randomInt(min, max));
  }

  generateRandomToken(byteLength = 32): string {
    return randomBytes(byteLength).toString('hex');
  }

  sha256Hex(value: string): string {
    return createHash('sha256').update(value, 'utf8').digest('hex');
  }

  computeOtpHmac(otpId: string, purpose: string, target: string, code: string): string {
    return createHmac('sha256', this.otpHmacSecret)
      .update(`${otpId}:${purpose}:${target}:${code}`, 'utf8')
      .digest('hex');
  }

  verifyOtpHmac(
    expectedHmac: string,
    otpId: string,
    purpose: string,
    target: string,
    code: string,
  ): boolean {
    const candidate = this.computeOtpHmac(otpId, purpose, target, code);
    const expectedBuf = Buffer.from(expectedHmac, 'hex');
    const candidateBuf = Buffer.from(candidate, 'hex');
    if (expectedBuf.length !== candidateBuf.length) {
      return false;
    }
    return timingSafeEqual(expectedBuf, candidateBuf);
  }

  encryptTotpSecret(plaintext: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.totpKey, iv);
    const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();
    return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
  }

  decryptTotpSecret(payload: string): string {
    const parts = payload.split(':');
    if (parts.length !== 3) {
      throw new Error('Malformed encrypted TOTP secret format.');
    }
    const [ivHex, tagHex, cipherHex] = parts as [string, string, string];
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(tagHex, 'hex');
    const ciphertext = Buffer.from(cipherHex, 'hex');
    const decipher = createDecipheriv('aes-256-gcm', this.totpKey, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return decrypted.toString('utf8');
  }
}
