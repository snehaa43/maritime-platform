import { randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import * as OTPAuth from 'otpauth';

const RECOVERY_CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

@Injectable()
export class TotpService {
  generateSecret(accountEmail: string): { base32Secret: string; otpauthUri: string } {
    const secret = new OTPAuth.Secret({ size: 20 });
    const totp = new OTPAuth.TOTP({
      issuer: 'Maritime Recruitment Admin',
      label: accountEmail,
      algorithm: 'SHA1',
      digits: 6,
      period: 30,
      secret,
    });

    return {
      base32Secret: secret.base32,
      otpauthUri: totp.toString(),
    };
  }

  verifyCode(base32Secret: string, code: string): boolean {
    const totp = new OTPAuth.TOTP({
      algorithm: 'SHA1',
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(base32Secret),
    });

    const delta = totp.validate({
      token: code.trim(),
      window: 1,
    });

    return delta !== null;
  }

  generateRecoveryCodes(count = 8): string[] {
    const codes: string[] = [];
    for (let i = 0; i < count; i += 1) {
      const bytes = randomBytes(8);
      let raw = '';
      for (let j = 0; j < 8; j += 1) {
        raw += RECOVERY_CHARSET[(bytes[j] ?? 0) % RECOVERY_CHARSET.length];
      }
      codes.push(`${raw.slice(0, 4)}-${raw.slice(4)}`);
    }
    return codes;
  }
}
