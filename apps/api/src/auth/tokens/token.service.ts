import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { type UserRole } from '@maritime/db';
import { type CookieOptions, type Response } from 'express';
import jwt, { type JwtPayload } from 'jsonwebtoken';

export type TokenAudience = 'public' | 'admin';

export interface AccessTokenClaims {
  sub: string;
  sid: string;
  role: UserRole;
  aud: TokenAudience;
}

export interface MfaChallengeClaims {
  sub: string;
  purpose: 'admin-mfa-challenge';
}

export const PUBLIC_ACCESS_COOKIE_NAME = 'mp_access';
export const PUBLIC_REFRESH_COOKIE_NAME = 'mp_refresh';
export const CSRF_COOKIE_NAME = 'mp_csrf';
export const DEVICE_COOKIE_NAME = 'mp_device';

export const PUBLIC_ACCESS_TTL_SECONDS = 15 * 60;
export const PUBLIC_REFRESH_TTL_SECONDS = 30 * 24 * 60 * 60;
export const ADMIN_ACCESS_TTL_SECONDS = 15 * 60;
export const ADMIN_REFRESH_TTL_SECONDS = 8 * 60 * 60;
export const ADMIN_IDLE_TIMEOUT_MS = 15 * 60 * 1000;

@Injectable()
export class TokenService {
  private readonly accessSecret: string;
  private readonly csrfSecret: string;
  private readonly isProduction: boolean;
  public readonly adminCookieName: string;
  public readonly adminRefreshCookieName: string;
  private readonly adminCookieDomain: string | undefined;

  constructor(configService: ConfigService) {
    this.accessSecret = configService.getOrThrow<string>('JWT_ACCESS_SECRET');
    this.csrfSecret = configService.getOrThrow<string>('CSRF_SECRET');
    this.isProduction = configService.get<string>('NODE_ENV') === 'production';
    this.adminCookieName = configService.get<string>('ADMIN_COOKIE_NAME') ?? 'mp_admin_access';
    this.adminRefreshCookieName =
      configService.get<string>('ADMIN_REFRESH_COOKIE_NAME') ?? 'mp_admin_refresh';
    const domain = configService.get<string>('ADMIN_COOKIE_DOMAIN')?.trim();
    this.adminCookieDomain = domain && domain.length > 0 ? domain : undefined;
  }

  signAccessToken(claims: AccessTokenClaims): string {
    const ttl = claims.aud === 'admin' ? ADMIN_ACCESS_TTL_SECONDS : PUBLIC_ACCESS_TTL_SECONDS;
    return jwt.sign(
      {
        sub: claims.sub,
        sid: claims.sid,
        role: claims.role,
      },
      this.accessSecret,
      {
        algorithm: 'HS256',
        issuer: 'maritime-api',
        audience: claims.aud,
        expiresIn: ttl,
      },
    );
  }

  verifyAccessToken(token: string, expectedAudience: TokenAudience): AccessTokenClaims {
    try {
      const decoded = jwt.verify(token, this.accessSecret, {
        algorithms: ['HS256'],
        issuer: 'maritime-api',
        audience: expectedAudience,
      }) as JwtPayload & { sid?: string; role?: UserRole };

      if (!decoded.sub || !decoded.sid || !decoded.role) {
        throw new UnauthorizedException({
          code: 'INVALID_ACCESS_TOKEN',
          message: 'Access token claims are incomplete.',
        });
      }

      return {
        sub: decoded.sub,
        sid: decoded.sid,
        role: decoded.role,
        aud: expectedAudience,
      };
    } catch (error: unknown) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException({
        code: 'INVALID_ACCESS_TOKEN',
        message: 'Access token is invalid or expired.',
      });
    }
  }

  signMfaChallengeToken(userId: string): string {
    return jwt.sign(
      {
        sub: userId,
        purpose: 'admin-mfa-challenge',
      },
      this.accessSecret,
      {
        algorithm: 'HS256',
        issuer: 'maritime-api',
        audience: 'admin-mfa-challenge',
        expiresIn: 5 * 60,
      },
    );
  }

  verifyMfaChallengeToken(token: string): MfaChallengeClaims {
    try {
      const decoded = jwt.verify(token, this.accessSecret, {
        algorithms: ['HS256'],
        issuer: 'maritime-api',
        audience: 'admin-mfa-challenge',
      }) as JwtPayload & { purpose?: string };

      if (!decoded.sub || decoded.purpose !== 'admin-mfa-challenge') {
        throw new UnauthorizedException({
          code: 'INVALID_MFA_CHALLENGE',
          message: 'MFA challenge token is invalid.',
        });
      }

      return {
        sub: decoded.sub,
        purpose: 'admin-mfa-challenge',
      };
    } catch {
      throw new UnauthorizedException({
        code: 'INVALID_MFA_CHALLENGE',
        message: 'MFA challenge token is invalid or expired.',
      });
    }
  }

  generateCsrfToken(): string {
    const nonce = randomBytes(24).toString('hex');
    const sig = createHmac('sha256', this.csrfSecret).update(nonce, 'utf8').digest('hex');
    return `${nonce}.${sig}`;
  }

  verifyCsrfToken(token: string): boolean {
    const parts = token.split('.');
    if (parts.length !== 2) return false;
    const [nonce, sig] = parts as [string, string];
    const expected = createHmac('sha256', this.csrfSecret).update(nonce, 'utf8').digest('hex');
    const sigBuf = Buffer.from(sig, 'hex');
    const expectedBuf = Buffer.from(expected, 'hex');
    if (sigBuf.length !== expectedBuf.length || sigBuf.length === 0) return false;
    return timingSafeEqual(sigBuf, expectedBuf);
  }

  private baseCookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.isProduction,
      sameSite: 'lax',
    };
  }

  setPublicAuthCookies(res: Response, accessToken: string, refreshToken: string): void {
    res.cookie(PUBLIC_ACCESS_COOKIE_NAME, accessToken, {
      ...this.baseCookieOptions(),
      path: '/',
      maxAge: PUBLIC_ACCESS_TTL_SECONDS * 1000,
    });
    res.cookie(PUBLIC_REFRESH_COOKIE_NAME, refreshToken, {
      ...this.baseCookieOptions(),
      path: '/v1/auth',
      maxAge: PUBLIC_REFRESH_TTL_SECONDS * 1000,
    });
  }

  clearPublicAuthCookies(res: Response): void {
    res.clearCookie(PUBLIC_ACCESS_COOKIE_NAME, { ...this.baseCookieOptions(), path: '/' });
    res.clearCookie(PUBLIC_REFRESH_COOKIE_NAME, { ...this.baseCookieOptions(), path: '/v1/auth' });
  }

  setAdminAuthCookies(res: Response, accessToken: string, refreshToken: string): void {
    const domainOpt = this.adminCookieDomain ? { domain: this.adminCookieDomain } : {};
    res.cookie(this.adminCookieName, accessToken, {
      ...this.baseCookieOptions(),
      ...domainOpt,
      path: '/v1/admin',
      maxAge: ADMIN_ACCESS_TTL_SECONDS * 1000,
    });
    res.cookie(this.adminRefreshCookieName, refreshToken, {
      ...this.baseCookieOptions(),
      ...domainOpt,
      path: '/v1/admin/auth',
      maxAge: ADMIN_REFRESH_TTL_SECONDS * 1000,
    });
  }

  clearAdminAuthCookies(res: Response): void {
    const domainOpt = this.adminCookieDomain ? { domain: this.adminCookieDomain } : {};
    res.clearCookie(this.adminCookieName, {
      ...this.baseCookieOptions(),
      ...domainOpt,
      path: '/v1/admin',
    });
    res.clearCookie(this.adminRefreshCookieName, {
      ...this.baseCookieOptions(),
      ...domainOpt,
      path: '/v1/admin/auth',
    });
  }
}
