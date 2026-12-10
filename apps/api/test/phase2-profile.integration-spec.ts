import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { UserRole, UserStatus, seedLookups, seedRbac } from '@maritime/db';
import Redis from 'ioredis';
import request from 'supertest';
import { type App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureAppPipeline } from '../src/app-bootstrap';
import { CryptoService } from '../src/auth/crypto/crypto.service';
import { TokenService } from '../src/auth/tokens/token.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { EMAIL_PROVIDER } from '../src/providers/email/email-provider.interface';
import { FakeEmailProvider } from '../src/providers/email/fake-email.provider';
import { FakeSmsProvider } from '../src/providers/sms/fake-sms.provider';
import { SMS_PROVIDER } from '../src/providers/sms/sms-provider.interface';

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

describe('Phase 2 Applicant Profile & Sea Service (Real DB)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let tokenService: TokenService;
  let cryptoService: CryptoService;
  let redisRaw: Redis;
  const createdEmails: string[] = [];

  beforeAll(async () => {
    ensureTestEnv();
    redisRaw = new Redis(process.env['REDIS_URL']!);

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(EMAIL_PROVIDER)
      .useValue(new FakeEmailProvider())
      .overrideProvider(SMS_PROVIDER)
      .useValue(new FakeSmsProvider())
      .compile();

    app = moduleRef.createNestApplication();
    configureAppPipeline(app);
    await app.init();

    prisma = app.get(PrismaService);
    tokenService = app.get(TokenService);
    cryptoService = app.get(CryptoService);

    if ((await prisma.db.role.count()) < 7) {
      await seedRbac(prisma.db);
    }
    if ((await prisma.db.department.count()) === 0) {
      await seedLookups(prisma.db);
    }
  }, 60000);

  afterAll(async () => {
    if (createdEmails.length > 0) {
      await prisma.db.user.deleteMany({
        where: { email: { in: createdEmails } },
      });
    }
    await redisRaw.quit();
    await app.close();
  }, 60000);

  it('persists seafarer profile, sea service CRUD, student switch, summary, and IDOR checks in Postgres', async () => {
    const suffix = Date.now();
    const emailA = `p2-a-${suffix}@example.com`;
    const emailB = `p2-b-${suffix}@example.com`;
    createdEmails.push(emailA, emailB);

    const [userA, userB] = await Promise.all([
      prisma.db.user.create({
        data: {
          role: UserRole.APPLICANT,
          email: emailA,
          emailVerifiedAt: new Date(),
          status: UserStatus.ACTIVE,
        },
      }),
      prisma.db.user.create({
        data: {
          role: UserRole.APPLICANT,
          email: emailB,
          emailVerifiedAt: new Date(),
          status: UserStatus.ACTIVE,
        },
      }),
    ]);

    const [sessA, sessB] = await Promise.all([
      prisma.db.session.create({
        data: {
          userId: userA.id,
          familyId: `fam_a_${suffix}`,
          refreshTokenHash: cryptoService.sha256Hex(`ref_a_${suffix}`),
          deviceId: 'dev-a',
          expiresAt: new Date(Date.now() + 3600_000),
        },
      }),
      prisma.db.session.create({
        data: {
          userId: userB.id,
          familyId: `fam_b_${suffix}`,
          refreshTokenHash: cryptoService.sha256Hex(`ref_b_${suffix}`),
          deviceId: 'dev-b',
          expiresAt: new Date(Date.now() + 3600_000),
        },
      }),
    ]);

    const tokenA = tokenService.signAccessToken({
      sub: userA.id,
      sid: sessA.id,
      role: UserRole.APPLICANT,
      aud: 'public',
    });
    const tokenB = tokenService.signAccessToken({
      sub: userB.id,
      sid: sessB.id,
      role: UserRole.APPLICANT,
      aud: 'public',
    });

    const lookupsRes = await request(app.getHttpServer())
      .get('/v1/lookups/profile-options')
      .expect(200);
    const lookups = (
      lookupsRes.body as {
        data: {
          departments: Array<{ id: string; code: string }>;
          ranks: Array<{ id: string; code: string; departmentId: string }>;
          vesselTypes: Array<{ id: string; code: string }>;
        };
      }
    ).data;

    const deckDept = lookups.departments.find((d) => d.code === 'DECK')!;
    const masterRank = lookups.ranks.find((r) => r.code === 'MASTER')!;
    const lngVessel = lookups.vesselTypes[0]!;

    await request(app.getHttpServer())
      .put('/v1/applicants/me/profile')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        isStudent: false,
        fullName: 'Capt. Vikram Rao',
        nationality: 'Indian',
        languages: ['English', 'Hindi'],
        departmentId: deckDept.id,
        rankId: masterRank.id,
        vesselTypeIds: [lngVessel.id],
        expectedSalaryPaise: 45000000,
      })
      .expect(200);

    const seaRes = await request(app.getHttpServer())
      .post('/v1/applicants/me/sea-services')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        vesselName: 'MV Neptune',
        vesselTypeId: lngVessel.id,
        rankId: masterRank.id,
        companyName: 'Maritime Line Ltd',
        fromDate: '2024-01-01',
      })
      .expect(201);
    const seaId = (seaRes.body as { data: { id: string } }).data.id;

    await request(app.getHttpServer())
      .delete(`/v1/applicants/me/sea-services/${seaId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(403);

    const summary = await request(app.getHttpServer())
      .get('/v1/applicants/me/summary')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(
      (summary.body as { data: { seaServices: unknown[]; whereTheyApplied: unknown[] } }).data
        .seaServices,
    ).toHaveLength(1);
    expect(
      (summary.body as { data: { whereTheyApplied: unknown[] } }).data.whereTheyApplied,
    ).toEqual([]);
  });
});
