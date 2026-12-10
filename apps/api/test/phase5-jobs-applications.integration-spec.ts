import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  CompanyMemberRole,
  CompanyVerificationStatus,
  UserRole,
  UserStatus,
  seedLookups,
  seedRbac,
} from '@maritime/db';
import Redis from 'ioredis';
import request from 'supertest';
import { type App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureAppPipeline } from '../src/app-bootstrap';
import { TokenService } from '../src/auth/tokens/token.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { EMAIL_PROVIDER } from '../src/providers/email/email-provider.interface';
import { FakeEmailProvider } from '../src/providers/email/fake-email.provider';
import { FakeSmsProvider } from '../src/providers/sms/fake-sms.provider';
import { SMS_PROVIDER } from '../src/providers/sms/sms-provider.interface';
import { FakeStorageProvider } from '../src/storage/fake-storage.provider';
import { STORAGE_PROVIDER } from '../src/storage/storage-provider.interface';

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

describe('Phase 5 Jobs and Applications Flow (Real DB)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let tokenService: TokenService;
  let redisRaw: Redis;
  const createdUserIds: string[] = [];
  const createdCompanyIds: string[] = [];

  beforeAll(async () => {
    ensureTestEnv();
    redisRaw = new Redis(process.env['REDIS_URL']!);

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(EMAIL_PROVIDER)
      .useClass(FakeEmailProvider)
      .overrideProvider(SMS_PROVIDER)
      .useClass(FakeSmsProvider)
      .overrideProvider(STORAGE_PROVIDER)
      .useClass(FakeStorageProvider)
      .compile();

    app = moduleRef.createNestApplication();
    configureAppPipeline(app);
    await app.init();

    prisma = app.get(PrismaService);
    tokenService = app.get(TokenService);

    await seedRbac(prisma.db);
    await seedLookups(prisma.db);
  });

  afterAll(async () => {
    if (prisma?.db) {
      if (createdCompanyIds.length > 0) {
        await prisma.db.company.deleteMany({ where: { id: { in: createdCompanyIds } } });
      }
      if (createdUserIds.length > 0) {
        await prisma.db.user.deleteMany({ where: { id: { in: createdUserIds } } });
      }
    }
    if (redisRaw) {
      await redisRaw.quit();
    }
    if (app) {
      await app.close();
    }
  });

  async function issuePublicBearer(role: UserRole): Promise<{ userId: string; token: string }> {
    const email = `p5-${role.toLowerCase()}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}@example.com`;
    const user = await prisma.db.user.create({
      data: { role, email, emailVerifiedAt: new Date(), status: UserStatus.ACTIVE },
    });
    createdUserIds.push(user.id);
    const session = await prisma.db.session.create({
      data: {
        userId: user.id,
        familyId: `fam_${user.id}`,
        refreshTokenHash: randomBytes(32).toString('hex'),
        deviceId: 'int-test-device',
        isAdminSession: false,
        expiresAt: new Date(Date.now() + 3600_000),
      },
    });
    return {
      userId: user.id,
      token: tokenService.signAccessToken({
        sub: user.id,
        sid: session.id,
        role,
        aud: 'public',
      }),
    };
  }

  it('persists verified job posting, search filtering, one-tap apply, viewed state, and status history', async () => {
    const recruiter = await issuePublicBearer(UserRole.COMPANY_ADMIN);
    const applicant = await issuePublicBearer(UserRole.APPLICANT);

    const company = await prisma.db.company.create({
      data: {
        legalName: `Phase 5 Test Lines ${Date.now()}`,
        registrationNumber: `REG-${Date.now()}`,
        website: 'https://phase5lines.example.com',
        businessEmail: `ops-${Date.now()}@phase5lines.example.com`,
        verificationStatus: CompanyVerificationStatus.VERIFIED,
        verifiedAt: new Date(),
        members: {
          create: {
            userId: recruiter.userId,
            memberRole: CompanyMemberRole.COMPANY_ADMIN,
          },
        },
      },
    });
    createdCompanyIds.push(company.id);

    const rank = await prisma.db.rank.findFirstOrThrow({ where: { isActive: true } });
    const vt = await prisma.db.vesselType.findFirstOrThrow({ where: { isActive: true } });

    await prisma.db.applicantProfile.create({
      data: {
        userId: applicant.userId,
        isStudent: false,
        fullName: 'Integration Seafarer',
        nationality: 'Indian',
        languages: ['English'],
        departmentId: rank.departmentId,
        rankId: rank.id,
      },
    });

    const jobRes = await request(app.getHttpServer())
      .post('/v1/recruiter/jobs')
      .set('Authorization', `Bearer ${recruiter.token}`)
      .send({
        title: 'Master Integration Test',
        rankId: rank.id,
        vesselTypeId: vt.id,
        location: 'Mumbai, India',
        salaryMinPaise: 60000000,
        joinDate: '2026-08-15',
        durationMonths: 6,
        requiredDocuments: ['Passport', 'CDC'],
      })
      .expect(201);

    const jobBody = jobRes.body as { data: { id: string } };
    const jobId = jobBody.data.id;

    const searchRes = await request(app.getHttpServer())
      .get('/v1/jobs')
      .query({ rankId: rank.id, location: 'Mumbai' })
      .expect(200);
    const searchBody = searchRes.body as { data: { items: Array<{ id: string }> } };
    expect(searchBody.data.items.some((item) => item.id === jobId)).toBe(true);

    const applyRes = await request(app.getHttpServer())
      .post(`/v1/jobs/${jobId}/apply`)
      .set('Authorization', `Bearer ${applicant.token}`)
      .send({ attachedDocumentLabels: ['Passport', 'CDC'] })
      .expect(201);
    const appId = (applyRes.body as { data: { id: string } }).data.id;

    await request(app.getHttpServer())
      .get(`/v1/recruiter/applications/${appId}`)
      .set('Authorization', `Bearer ${recruiter.token}`)
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/v1/recruiter/applications/${appId}/stage`)
      .set('Authorization', `Bearer ${recruiter.token}`)
      .send({ stage: 'INTERVIEW', notes: 'Approved for interview', tags: ['priority'] })
      .expect(200);

    const tracker = await request(app.getHttpServer())
      .get('/v1/applicants/me/applications')
      .set('Authorization', `Bearer ${applicant.token}`)
      .expect(200);
    const trackerBody = tracker.body as {
      data: Array<{ applicantStatus: string; viewed: boolean }>;
    };
    expect(trackerBody.data[0]?.applicantStatus).toBe('SHORTLISTED');
    expect(trackerBody.data[0]?.viewed).toBe(true);
  });
});
