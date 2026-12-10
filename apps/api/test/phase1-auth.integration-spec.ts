import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { Controller, Get, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { OtpChannel, OtpPurpose, UserRole, UserStatus, seedRbac } from '@maritime/db';
import { type NextFunction, type Response } from 'express';
import Redis from 'ioredis';
import * as OTPAuth from 'otpauth';
import request from 'supertest';
import { type App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureAppPipeline } from '../src/app-bootstrap';
import { CryptoService } from '../src/auth/crypto/crypto.service';
import { AdminRoute } from '../src/auth/decorators/admin-route.decorator';
import { RequirePermissions } from '../src/auth/decorators/permissions.decorator';
import { Roles } from '../src/auth/decorators/roles.decorator';
import {
  RequestIdMiddleware,
  type RequestWithId,
} from '../src/common/middleware/request-id.middleware';
import { PrismaService } from '../src/prisma/prisma.service';
import { EMAIL_PROVIDER } from '../src/providers/email/email-provider.interface';
import { FakeEmailProvider } from '../src/providers/email/fake-email.provider';
import { FakeSmsProvider } from '../src/providers/sms/fake-sms.provider';
import { SMS_PROVIDER } from '../src/providers/sms/sms-provider.interface';

@Controller({ path: 'rbac-test-probe', version: '1' })
class RbacProbeController {
  @Get('applicant-only')
  @Roles(UserRole.APPLICANT)
  @RequirePermissions({ action: 'read', resource: 'applicant:portal' })
  applicantOnly() {
    return { scope: 'applicant' };
  }

  @Get('recruiter-portal')
  @RequirePermissions({ action: 'read', resource: 'recruiter:portal' })
  recruiterPortal() {
    return { scope: 'recruiter' };
  }

  @Get('company-members')
  @RequirePermissions({ action: 'manage', resource: 'company:members' })
  companyMembers() {
    return { scope: 'company_admin' };
  }

  @Get('admin-verification')
  @AdminRoute()
  @RequirePermissions({ action: 'manage', resource: 'admin:verification' })
  adminVerification() {
    return { scope: 'verification' };
  }

  @Get('admin-finance')
  @AdminRoute()
  @RequirePermissions({ action: 'read', resource: 'admin:finance' })
  adminFinance() {
    return { scope: 'finance' };
  }

  @Get('admin-audit')
  @AdminRoute()
  @RequirePermissions({ action: 'read', resource: 'admin:audit' })
  adminAudit() {
    return { scope: 'audit' };
  }
}

function ensureTestEnv(): void {
  process.env['NODE_ENV'] = 'test';
  process.env['JWT_ACCESS_SECRET'] ||= randomBytes(32).toString('hex');
  process.env['JWT_REFRESH_SECRET'] ||= randomBytes(32).toString('hex');
  process.env['OTP_HMAC_SECRET'] ||= randomBytes(32).toString('hex');
  process.env['TOTP_ENCRYPTION_KEY'] ||= randomBytes(32).toString('hex');
  process.env['CSRF_SECRET'] ||= randomBytes(32).toString('hex');
  process.env['REDIS_URL'] ||= 'redis://127.0.0.1:6379';
  process.env['SMS_ALLOWED_COUNTRY_CODES'] ||= '91';
  process.env['SMS_DAILY_GLOBAL_CAP'] ||= '500';
}

describe('Phase 1 Auth, OTP, Sessions, Admin MFA & RBAC (Real DB + Redis)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let cryptoService: CryptoService;
  let redisRaw: Redis;
  let fakeEmail: FakeEmailProvider;
  let fakeSms: FakeSmsProvider;

  const runPrefix = `p1-${Date.now()}`;
  const runPhoneSeed = String(Date.now()).slice(-7);
  const testEmailPattern = `@${runPrefix}.example.com`;
  const createdEmails: string[] = [];
  const createdPhones: string[] = [];

  async function clearRedisTestKeys(): Promise<void> {
    const patterns = [
      'rl:otp:*',
      'cooldown:otp:*',
      'lock:otp:*',
      'pending_reg:*',
      'rl:admin:*',
      'rl:sms:global:*',
    ];
    for (const pattern of patterns) {
      const keys = await redisRaw.keys(pattern);
      if (keys.length > 0) {
        await redisRaw.del(...keys);
      }
    }
  }

  async function cleanupDatabase(): Promise<void> {
    if (createdEmails.length > 0 || createdPhones.length > 0) {
      await prisma.db.auditLog.deleteMany({
        where: {
          OR: [
            { actor: { email: { in: createdEmails } } },
            { actor: { phone: { in: createdPhones } } },
          ],
        },
      });
      await prisma.db.authOtp.deleteMany({
        where: {
          target: { in: [...createdEmails, ...createdPhones] },
        },
      });
      await prisma.db.adminInvite.deleteMany({
        where: {
          email: { in: createdEmails },
        },
      });
      await prisma.db.user.deleteMany({
        where: {
          OR: [{ email: { in: createdEmails } }, { phone: { in: createdPhones } }],
        },
      });
    }
  }

  beforeAll(async () => {
    ensureTestEnv();
    fakeEmail = new FakeEmailProvider();
    fakeSms = new FakeSmsProvider();
    redisRaw = new Redis(process.env['REDIS_URL']!);

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [RbacProbeController],
    })
      .overrideProvider(EMAIL_PROVIDER)
      .useValue(fakeEmail)
      .overrideProvider(SMS_PROVIDER)
      .useValue(fakeSms)
      .compile();

    app = moduleRef.createNestApplication();
    const requestIdMiddleware = new RequestIdMiddleware();
    app.use((req: RequestWithId, res: Response, next: NextFunction) => {
      requestIdMiddleware.use(req, res, next);
    });
    configureAppPipeline(app);
    await app.init();

    prisma = app.get(PrismaService);
    cryptoService = app.get(CryptoService);
    const existingRoleCount = await prisma.db.role.count();
    if (existingRoleCount < 7) {
      await seedRbac(prisma.db);
    }
    await clearRedisTestKeys();
  }, 60000);

  afterAll(async () => {
    await cleanupDatabase();
    await clearRedisTestKeys();
    await redisRaw.quit();
    await app.close();
  }, 60000);

  beforeEach(async () => {
    fakeEmail.clear();
    fakeSms.clear();
    await clearRedisTestKeys();
  });

  it('registers & logs in an APPLICANT via Email OTP with keyed HMAC, optional password, and consents', async () => {
    const email = `applicant${testEmailPattern}`;
    createdEmails.push(email);

    // Reject weak password (missing uppercase or special char)
    await request(app.getHttpServer())
      .post('/v1/auth/register/start')
      .send({
        channel: 'EMAIL',
        email,
        role: 'APPLICANT',
        password: 'weak',
        acceptTerms: true,
        acceptRecruiterVisibility: true,
      })
      .expect(400);

    // Reject missing consent
    await request(app.getHttpServer())
      .post('/v1/auth/register/start')
      .send({
        channel: 'EMAIL',
        email,
        role: 'APPLICANT',
        password: 'Sea@123',
        acceptTerms: false,
        acceptRecruiterVisibility: true,
      })
      .expect(400);

    // Start valid registration
    const startRes = await request(app.getHttpServer())
      .post('/v1/auth/register/start')
      .send({
        channel: 'EMAIL',
        email,
        role: 'APPLICANT',
        password: 'Sea@123',
        acceptTerms: true,
        acceptRecruiterVisibility: true,
      })
      .expect(200);

    const startBody = startRes.body as { data: { otpId: string; resendCooldownSeconds: number } };
    expect(startBody.data.resendCooldownSeconds).toBe(60);

    const sentCode = fakeEmail.getLastOtpFor(email);
    expect(sentCode).toMatch(/^\d{6}$/);

    // Stored OTP uses keyed HMAC (never plaintext code)
    const otpRecord = await prisma.db.authOtp.findUniqueOrThrow({
      where: { id: startBody.data.otpId },
    });
    expect(otpRecord.codeHmac).toBeTruthy();
    expect(otpRecord.codeHmac).not.toBe(sentCode);

    // Verify OTP and inspect cookies + tokens + consents
    const verifyRes = await request(app.getHttpServer())
      .post('/v1/auth/register/verify')
      .set('x-device-id', 'device-applicant-1')
      .send({
        channel: 'EMAIL',
        email,
        code: sentCode,
      })
      .expect(201);

    const verifyBody = verifyRes.body as {
      data: {
        user: { id: string; role: string; email: string; hasPassword: boolean };
        tokens: { accessToken: string; refreshToken: string };
      };
    };
    expect(verifyBody.data.user.role).toBe('APPLICANT');
    expect(verifyBody.data.user.hasPassword).toBe(true);

    const consents = await prisma.db.consentRecord.findMany({
      where: { userId: verifyBody.data.user.id },
    });
    expect(consents).toHaveLength(2);

    // Optional password login works too
    const pwLoginRes = await request(app.getHttpServer())
      .post('/v1/auth/login/password')
      .set('x-device-id', 'device-applicant-2')
      .send({
        channel: 'EMAIL',
        email,
        password: 'Sea@123',
      })
      .expect(200);
    expect(
      (pwLoginRes.body as { data: { tokens: { accessToken: string } } }).data.tokens.accessToken,
    ).toBeTruthy();

    // Email OTP login works
    await request(app.getHttpServer())
      .post('/v1/auth/login/otp/start')
      .send({ channel: 'EMAIL', email })
      .expect(200);
    const loginCode = fakeEmail.getLastOtpFor(email);
    await request(app.getHttpServer())
      .post('/v1/auth/login/otp/verify')
      .send({ channel: 'EMAIL', email, code: loginCode })
      .expect(200);
  });

  it('registers RECRUITER via +91 Phone OTP without storing code and rejects unsupported country codes', async () => {
    const phone = `+9199${runPhoneSeed}0`;
    createdPhones.push(phone);

    // Reject US +1 number when only 91 is supported
    await request(app.getHttpServer())
      .post('/v1/auth/register/start')
      .send({
        channel: 'PHONE',
        phone: '+14155551234',
        role: 'RECRUITER',
        acceptTerms: true,
        acceptRecruiterVisibility: true,
      })
      .expect(400);

    const startRes = await request(app.getHttpServer())
      .post('/v1/auth/register/start')
      .set('x-device-id', 'device-recruiter-1')
      .send({
        channel: 'PHONE',
        phone,
        role: 'RECRUITER',
        acceptTerms: true,
        acceptRecruiterVisibility: true,
      })
      .expect(200);

    const otpId = (startRes.body as { data: { otpId: string } }).data.otpId;
    const otpRow = await prisma.db.authOtp.findUniqueOrThrow({ where: { id: otpId } });
    expect(otpRow.codeHmac).toBeNull();
    expect(otpRow.providerVerificationId).toContain('fake-mc-');

    const smsCode = fakeSms.getLastCodeFor(phone);
    expect(smsCode).toMatch(/^\d{6}$/);

    const verifyRes = await request(app.getHttpServer())
      .post('/v1/auth/register/verify')
      .set('x-device-id', 'device-recruiter-1')
      .send({
        channel: 'PHONE',
        phone,
        code: smsCode,
      })
      .expect(201);

    const body = verifyRes.body as { data: { user: { role: string; phone: string } } };
    expect(body.data.user.role).toBe('RECRUITER');
    expect(body.data.user.phone).toBe(phone);
  });

  it('enforces OTP expiry, 5 failed attempt exhaustion, resend cooldown, rate limits, and global SMS cap', async () => {
    const email = `ratelimit${testEmailPattern}`;
    const phone = `+9199${runPhoneSeed}1`;
    createdEmails.push(email);
    createdPhones.push(phone);

    // 1. Send registration email OTP -> hit 60s resend cooldown on immediate retry
    const first = await request(app.getHttpServer())
      .post('/v1/auth/register/start')
      .send({
        channel: 'EMAIL',
        email,
        role: 'APPLICANT',
        acceptTerms: true,
        acceptRecruiterVisibility: true,
      })
      .expect(200);
    const firstOtpId = (first.body as { data: { otpId: string } }).data.otpId;

    await request(app.getHttpServer())
      .post('/v1/auth/register/start')
      .send({
        channel: 'EMAIL',
        email,
        role: 'APPLICANT',
        acceptTerms: true,
        acceptRecruiterVisibility: true,
      })
      .expect(429);

    // 2. Backdate OTP expiry -> verify returns 401 OTP_EXPIRED
    await prisma.db.authOtp.update({
      where: { id: firstOtpId },
      data: { expiresAt: new Date(Date.now() - 60_000) },
    });
    const code1 = fakeEmail.getLastOtpFor(email);
    await request(app.getHttpServer())
      .post('/v1/auth/register/verify')
      .send({ channel: 'EMAIL', email, code: code1 })
      .expect(401);

    // 3. Clear cooldown & issue fresh OTP -> exhaust 5 wrong attempts -> 429 lockout
    await clearRedisTestKeys();
    await request(app.getHttpServer())
      .post('/v1/auth/register/start')
      .send({
        channel: 'EMAIL',
        email,
        role: 'APPLICANT',
        acceptTerms: true,
        acceptRecruiterVisibility: true,
      })
      .expect(200);

    for (let attempt = 1; attempt <= 5; attempt += 1) {
      await request(app.getHttpServer())
        .post('/v1/auth/register/verify')
        .send({ channel: 'EMAIL', email, code: '000000' })
        .expect(401);
    }

    await request(app.getHttpServer())
      .post('/v1/auth/register/start')
      .send({
        channel: 'EMAIL',
        email,
        role: 'APPLICANT',
        acceptTerms: true,
        acceptRecruiterVisibility: true,
      })
      .expect(429);

    // 4. Verify per-email send limit (max 5 / hr) when cooldown keys are cleared between sends
    await clearRedisTestKeys();
    for (let i = 0; i < 5; i += 1) {
      await redisRaw.del(
        `cooldown:otp:${OtpChannel.EMAIL}:${OtpPurpose.REGISTER}:${cryptoService.sha256Hex(email)}`,
      );
      await request(app.getHttpServer())
        .post('/v1/auth/register/start')
        .send({
          channel: 'EMAIL',
          email,
          role: 'APPLICANT',
          acceptTerms: true,
          acceptRecruiterVisibility: true,
        })
        .expect(200);
    }
    await redisRaw.del(
      `cooldown:otp:${OtpChannel.EMAIL}:${OtpPurpose.REGISTER}:${cryptoService.sha256Hex(email)}`,
    );
    await request(app.getHttpServer())
      .post('/v1/auth/register/start')
      .send({
        channel: 'EMAIL',
        email,
        role: 'APPLICANT',
        acceptTerms: true,
        acceptRecruiterVisibility: true,
      })
      .expect(429);

    // 5. Verify global daily SMS cap blocks Message Central sends
    await clearRedisTestKeys();
    const utcDay = new Date().toISOString().slice(0, 10);
    await redisRaw.set(`rl:sms:global:${utcDay}`, '500', 'EX', 3600);
    await request(app.getHttpServer())
      .post('/v1/auth/register/start')
      .set('x-device-id', 'device-cap-check')
      .send({
        channel: 'PHONE',
        phone,
        role: 'APPLICANT',
        acceptTerms: true,
        acceptRecruiterVisibility: true,
      })
      .expect(429);
    expect(fakeSms.sendCount).toBe(0);
  });

  it('links second identifier, rejects conflicts with 409, enforces CSRF, refresh rotation & reuse detection, logout-all & suspension', async () => {
    const email1 = `link1${testEmailPattern}`;
    const email2 = `link2${testEmailPattern}`;
    const phone1 = `+9199${runPhoneSeed}2`;
    const phone2 = `+9199${runPhoneSeed}3`;
    createdEmails.push(email1, email2);
    createdPhones.push(phone1, phone2);

    // Register user 1 with email1
    await request(app.getHttpServer())
      .post('/v1/auth/register/start')
      .send({
        channel: 'EMAIL',
        email: email1,
        role: 'APPLICANT',
        acceptTerms: true,
        acceptRecruiterVisibility: true,
      })
      .expect(200);
    const u1Res = await request(app.getHttpServer())
      .post('/v1/auth/register/verify')
      .set('x-device-id', 'dev-1')
      .send({ channel: 'EMAIL', email: email1, code: fakeEmail.getLastOtpFor(email1) })
      .expect(201);
    const u1Cookies = u1Res.headers['set-cookie'] as unknown as string[];
    const u1Tokens = (
      u1Res.body as {
        data: { user: { id: string }; tokens: { accessToken: string; refreshToken: string } };
      }
    ).data;

    // Register user 2 with phone2
    await request(app.getHttpServer())
      .post('/v1/auth/register/start')
      .set('x-device-id', 'dev-2')
      .send({
        channel: 'PHONE',
        phone: phone2,
        role: 'APPLICANT',
        acceptTerms: true,
        acceptRecruiterVisibility: true,
      })
      .expect(200);
    await request(app.getHttpServer())
      .post('/v1/auth/register/verify')
      .set('x-device-id', 'dev-2')
      .send({ channel: 'PHONE', phone: phone2, code: fakeSms.getLastCodeFor(phone2) })
      .expect(201);

    // Cookie mutation without CSRF fails with 403
    const csrfRes = await request(app.getHttpServer()).get('/v1/auth/csrf').expect(200);
    const csrfToken = (csrfRes.body as { data: { csrfToken: string } }).data.csrfToken;
    const csrfCookies = csrfRes.headers['set-cookie'] as unknown as string[];

    await request(app.getHttpServer())
      .post('/v1/auth/link/start')
      .set('Cookie', u1Cookies)
      .send({ channel: 'PHONE', phone: phone1 })
      .expect(403);

    // Link phone1 to user 1 with valid CSRF + cookie
    await request(app.getHttpServer())
      .post('/v1/auth/link/start')
      .set('Cookie', [...u1Cookies, ...csrfCookies])
      .set('x-csrf-token', csrfToken)
      .set('x-device-id', 'dev-1')
      .send({ channel: 'PHONE', phone: phone1 })
      .expect(200);

    await request(app.getHttpServer())
      .post('/v1/auth/link/verify')
      .set('Authorization', `Bearer ${u1Tokens.tokens.accessToken}`)
      .send({ channel: 'PHONE', phone: phone1, code: fakeSms.getLastCodeFor(phone1) })
      .expect(200);

    // Conflict when user 1 tries to link phone2 owned by user 2 (never auto-merged)
    await request(app.getHttpServer())
      .post('/v1/auth/link/start')
      .set('Authorization', `Bearer ${u1Tokens.tokens.accessToken}`)
      .send({ channel: 'PHONE', phone: phone2 })
      .expect(409);

    // Refresh rotation
    const refresh1 = await request(app.getHttpServer())
      .post('/v1/auth/refresh')
      .send({ refreshToken: u1Tokens.tokens.refreshToken })
      .expect(200);
    const rotated = (
      refresh1.body as { data: { tokens: { accessToken: string; refreshToken: string } } }
    ).data.tokens;
    expect(rotated.refreshToken).not.toBe(u1Tokens.tokens.refreshToken);

    // Reuse detection: replaying old refreshToken revokes entire family (including rotated child!)
    await request(app.getHttpServer())
      .post('/v1/auth/refresh')
      .send({ refreshToken: u1Tokens.tokens.refreshToken })
      .expect(401);

    await request(app.getHttpServer())
      .post('/v1/auth/refresh')
      .send({ refreshToken: rotated.refreshToken })
      .expect(401);

    // Sign in again on 2 devices -> logout-all revokes both
    await clearRedisTestKeys();
    await request(app.getHttpServer())
      .post('/v1/auth/login/otp/start')
      .send({ channel: 'EMAIL', email: email1 })
      .expect(200);
    const s1 = await request(app.getHttpServer())
      .post('/v1/auth/login/otp/verify')
      .set('x-device-id', 'dev-a')
      .send({ channel: 'EMAIL', email: email1, code: fakeEmail.getLastOtpFor(email1) })
      .expect(200);
    const s1Access = (s1.body as { data: { tokens: { accessToken: string } } }).data.tokens
      .accessToken;

    await clearRedisTestKeys();
    await request(app.getHttpServer())
      .post('/v1/auth/login/otp/start')
      .send({ channel: 'EMAIL', email: email1 })
      .expect(200);
    const s2 = await request(app.getHttpServer())
      .post('/v1/auth/login/otp/verify')
      .set('x-device-id', 'dev-b')
      .send({ channel: 'EMAIL', email: email1, code: fakeEmail.getLastOtpFor(email1) })
      .expect(200);
    const s2Access = (s2.body as { data: { tokens: { accessToken: string } } }).data.tokens
      .accessToken;

    await request(app.getHttpServer())
      .post('/v1/auth/logout-all')
      .set('Authorization', `Bearer ${s1Access}`)
      .expect(200);

    await request(app.getHttpServer())
      .get('/v1/auth/me')
      .set('Authorization', `Bearer ${s2Access}`)
      .expect(401);
  });

  it('enforces Admin invite -> email OTP + password + TOTP MFA, idle timeout, cookie isolation, forced suspension, and all 7 RBAC roles', async () => {
    const superEmail = `super${testEmailPattern}`;
    const officerEmail = `officer${testEmailPattern}`;
    const supportEmail = `support${testEmailPattern}`;
    const financeEmail = `finance${testEmailPattern}`;
    const applicantEmail = `rbac_app${testEmailPattern}`;
    const recruiterEmail = `rbac_rec${testEmailPattern}`;
    const companyAdminEmail = `rbac_ca${testEmailPattern}`;
    createdEmails.push(
      superEmail,
      officerEmail,
      supportEmail,
      financeEmail,
      applicantEmail,
      recruiterEmail,
      companyAdminEmail,
    );

    // Public registration cannot pick admin roles
    await request(app.getHttpServer())
      .post('/v1/auth/register/start')
      .send({
        channel: 'EMAIL',
        email: superEmail,
        role: 'SUPER_ADMIN',
        acceptTerms: true,
        acceptRecruiterVisibility: true,
      })
      .expect(400);

    // Create seeded SUPER_ADMIN user directly in test DB
    const passwordHash = await cryptoService.hashPassword('Admin@2026');
    const superUser = await prisma.db.user.create({
      data: {
        role: UserRole.SUPER_ADMIN,
        email: superEmail,
        emailVerifiedAt: new Date(),
        passwordHash,
        status: UserStatus.ACTIVE,
      },
    });

    // Step 1: Admin login start (email + password -> email OTP)
    await request(app.getHttpServer())
      .post('/v1/admin/auth/login/start')
      .send({ email: superEmail, password: 'Admin@2026' })
      .expect(200);

    // Step 2: Verify email OTP -> MFA_SETUP_REQUIRED + otpauthUri
    const otpVerify = await request(app.getHttpServer())
      .post('/v1/admin/auth/login/verify-otp')
      .send({ email: superEmail, code: fakeEmail.getLastOtpFor(superEmail) })
      .expect(200);

    const otpData = (
      otpVerify.body as {
        data: { status: string; challengeToken: string; otpauthUri: string };
      }
    ).data;
    expect(otpData.status).toBe('MFA_SETUP_REQUIRED');
    expect(otpData.otpauthUri).toContain('otpauth://totp/');

    const parsedTotp = OTPAuth.URI.parse(otpData.otpauthUri);
    const liveTotpCode = parsedTotp.generate();

    // Step 3: Verify TOTP -> receive isolated admin session + 8 recovery codes
    const mfaRes = await request(app.getHttpServer())
      .post('/v1/admin/auth/login/verify-mfa')
      .send({ challengeToken: otpData.challengeToken, totpCode: liveTotpCode })
      .expect(200);

    const mfaData = (
      mfaRes.body as {
        data: {
          tokens: { sessionId: string; accessToken: string };
          recoveryCodes: string[];
        };
      }
    ).data;
    expect(mfaData.recoveryCodes).toHaveLength(8);
    const adminCookies = mfaRes.headers['set-cookie'] as unknown as string[];

    // Cookie isolation: admin cookie MUST NOT work on public /v1/auth/me!
    await request(app.getHttpServer()).get('/v1/auth/me').set('Cookie', adminCookies).expect(401);

    // Admin access works on /v1/admin/auth/me
    await request(app.getHttpServer())
      .get('/v1/admin/auth/me')
      .set('Authorization', `Bearer ${mfaData.tokens.accessToken}`)
      .expect(200);

    // SUPER_ADMIN creates invite for VERIFICATION_OFFICER
    await request(app.getHttpServer())
      .post('/v1/admin/accounts/invites')
      .set('Authorization', `Bearer ${mfaData.tokens.accessToken}`)
      .send({ email: officerEmail, role: 'VERIFICATION_OFFICER' })
      .expect(201);

    const inviteEmail = fakeEmail.sentEmails.find((m) => m.to === officerEmail);
    const inviteTokenMatch = inviteEmail?.text.match(/token=([a-f0-9]+)/);
    const inviteToken = inviteTokenMatch?.[1];
    expect(inviteToken).toBeTruthy();

    await request(app.getHttpServer())
      .post('/v1/admin/accounts/invites/accept')
      .send({ token: inviteToken, password: 'Officer@2026' })
      .expect(201);

    // Create remaining roles and active sessions to prove full 7-role RBAC matrix
    const createActiveSessionForRole = async (email: string, role: UserRole, isAdmin: boolean) => {
      const user = await prisma.db.user.create({
        data: {
          role,
          email,
          emailVerifiedAt: new Date(),
          passwordHash,
          status: UserStatus.ACTIVE,
          ...(isAdmin
            ? {
                totpSecretEncrypted: cryptoService.encryptTotpSecret('JBSWY3DPEHPK3PXP'),
                totpEnabledAt: new Date(),
              }
            : {}),
        },
      });
      const rawRefresh = cryptoService.generateRandomToken(32);
      const sess = await prisma.db.session.create({
        data: {
          userId: user.id,
          familyId: `fam-${user.id}`,
          refreshTokenHash: cryptoService.sha256Hex(rawRefresh),
          deviceId: `dev-${role}`,
          isAdminSession: isAdmin,
          expiresAt: new Date(Date.now() + 3600_000),
        },
      });
      return { user, sessionId: sess.id };
    };

    const { TokenService } = await import('../src/auth/tokens/token.service');
    const tokenService = app.get(TokenService);

    const applicant = await createActiveSessionForRole(applicantEmail, UserRole.APPLICANT, false);
    const recruiter = await createActiveSessionForRole(recruiterEmail, UserRole.RECRUITER, false);
    const companyAdmin = await createActiveSessionForRole(
      companyAdminEmail,
      UserRole.COMPANY_ADMIN,
      false,
    );
    const officerUser = await prisma.db.user.findUniqueOrThrow({ where: { email: officerEmail } });
    const officerToken = await (async () => {
      const sess = await prisma.db.session.create({
        data: {
          userId: officerUser.id,
          familyId: `fam-${officerUser.id}`,
          refreshTokenHash: cryptoService.sha256Hex(cryptoService.generateRandomToken(32)),
          deviceId: 'dev-officer',
          isAdminSession: true,
          expiresAt: new Date(Date.now() + 3600_000),
        },
      });
      await prisma.db.user.update({
        where: { id: officerUser.id },
        data: {
          totpSecretEncrypted: cryptoService.encryptTotpSecret('JBSWY3DPEHPK3PXP'),
          totpEnabledAt: new Date(),
        },
      });
      return tokenService.signAccessToken({
        sub: officerUser.id,
        sid: sess.id,
        role: UserRole.VERIFICATION_OFFICER,
        aud: 'admin',
      });
    })();

    const support = await createActiveSessionForRole(supportEmail, UserRole.SUPPORT_AGENT, true);
    const finance = await createActiveSessionForRole(financeEmail, UserRole.FINANCE, true);

    const appToken = tokenService.signAccessToken({
      sub: applicant.user.id,
      sid: applicant.sessionId,
      role: UserRole.APPLICANT,
      aud: 'public',
    });
    const recToken = tokenService.signAccessToken({
      sub: recruiter.user.id,
      sid: recruiter.sessionId,
      role: UserRole.RECRUITER,
      aud: 'public',
    });
    const caToken = tokenService.signAccessToken({
      sub: companyAdmin.user.id,
      sid: companyAdmin.sessionId,
      role: UserRole.COMPANY_ADMIN,
      aud: 'public',
    });
    const supToken = tokenService.signAccessToken({
      sub: support.user.id,
      sid: support.sessionId,
      role: UserRole.SUPPORT_AGENT,
      aud: 'admin',
    });
    const finToken = tokenService.signAccessToken({
      sub: finance.user.id,
      sid: finance.sessionId,
      role: UserRole.FINANCE,
      aud: 'admin',
    });

    // RBAC Matrix checks across all 7 roles
    await request(app.getHttpServer())
      .get('/v1/rbac-test-probe/applicant-only')
      .set('Authorization', `Bearer ${appToken}`)
      .expect(200);
    await request(app.getHttpServer())
      .get('/v1/rbac-test-probe/applicant-only')
      .set('Authorization', `Bearer ${recToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get('/v1/rbac-test-probe/recruiter-portal')
      .set('Authorization', `Bearer ${recToken}`)
      .expect(200);
    await request(app.getHttpServer())
      .get('/v1/rbac-test-probe/recruiter-portal')
      .set('Authorization', `Bearer ${caToken}`)
      .expect(200);
    await request(app.getHttpServer())
      .get('/v1/rbac-test-probe/recruiter-portal')
      .set('Authorization', `Bearer ${appToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get('/v1/rbac-test-probe/company-members')
      .set('Authorization', `Bearer ${caToken}`)
      .expect(200);
    await request(app.getHttpServer())
      .get('/v1/rbac-test-probe/company-members')
      .set('Authorization', `Bearer ${recToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get('/v1/rbac-test-probe/admin-verification')
      .set('Authorization', `Bearer ${officerToken}`)
      .expect(200);
    await request(app.getHttpServer())
      .get('/v1/rbac-test-probe/admin-verification')
      .set('Authorization', `Bearer ${finToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get('/v1/rbac-test-probe/admin-finance')
      .set('Authorization', `Bearer ${finToken}`)
      .expect(200);
    await request(app.getHttpServer())
      .get('/v1/rbac-test-probe/admin-finance')
      .set('Authorization', `Bearer ${supToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get('/v1/rbac-test-probe/admin-audit')
      .set('Authorization', `Bearer ${supToken}`)
      .expect(200);
    await request(app.getHttpServer())
      .get('/v1/rbac-test-probe/admin-audit')
      .set('Authorization', `Bearer ${officerToken}`)
      .expect(403);

    // Only SUPER_ADMIN can create invites or reset another admin's MFA
    await request(app.getHttpServer())
      .post('/v1/admin/accounts/invites')
      .set('Authorization', `Bearer ${supToken}`)
      .send({ email: `denied${testEmailPattern}`, role: 'FINANCE' })
      .expect(403);

    await request(app.getHttpServer())
      .post(`/v1/admin/accounts/${officerUser.id}/mfa/reset`)
      .set('Authorization', `Bearer ${supToken}`)
      .send({ reason: 'Unauthorized reset attempt' })
      .expect(403);

    await request(app.getHttpServer())
      .post(`/v1/admin/accounts/${officerUser.id}/mfa/reset`)
      .set('Authorization', `Bearer ${mfaData.tokens.accessToken}`)
      .send({ reason: 'Lost phone recovery' })
      .expect(200);

    // SUPPORT_AGENT suspends applicant -> forced immediate sign-out
    await request(app.getHttpServer())
      .post(`/v1/admin/accounts/${applicant.user.id}/suspend`)
      .set('Authorization', `Bearer ${supToken}`)
      .send({ reason: 'Fraud investigation' })
      .expect(200);

    await request(app.getHttpServer())
      .get('/v1/auth/me')
      .set('Authorization', `Bearer ${appToken}`)
      .expect(401);

    // Admin idle timeout (15 min) revokes session cleanly
    await prisma.db.session.update({
      where: { id: mfaData.tokens.sessionId },
      data: { lastActivityAt: new Date(Date.now() - 20 * 60 * 1000) },
    });
    await request(app.getHttpServer())
      .get('/v1/admin/auth/me')
      .set('Authorization', `Bearer ${mfaData.tokens.accessToken}`)
      .expect(401);

    // Verify audit logs captured key events
    const auditActions = await prisma.db.auditLog.findMany({
      where: { actorUserId: superUser.id },
      select: { action: true },
    });
    expect(auditActions.map((a) => a.action)).toContain('ADMIN_LOGIN_MFA');
    expect(auditActions.map((a) => a.action)).toContain('ADMIN_INVITE_CREATED');
    expect(auditActions.map((a) => a.action)).toContain('ADMIN_MFA_RESET');
  });
});
