import { randomBytes } from 'node:crypto';
import { type INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { UserRole, UserStatus } from '@maritime/db';
import request from 'supertest';
import { type App } from 'supertest/types';
import { configureAppPipeline } from '../src/app-bootstrap';
import { JwtAuthGuard } from '../src/auth/guards/jwt-auth.guard';
import { RbacGuard } from '../src/auth/guards/rbac.guard';
import { TokenService } from '../src/auth/tokens/token.service';
import { validateApiEnv } from '../src/config/env.config';
import { LookupsModule } from '../src/lookups/lookups.module';
import { PrismaModule } from '../src/prisma/prisma.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { ProfilesModule } from '../src/profiles/profiles.module';

interface StoredSeaService {
  id: string;
  profileId: string;
  vesselName: string;
  vesselTypeId: string;
  rankId: string;
  companyName: string;
  fromDate: Date;
  toDate: Date | null;
  createdAt: Date;
}

interface StoredProfile {
  id: string;
  userId: string;
  isStudent: boolean;
  fullName: string;
  dateOfBirth: Date | null;
  nationality: string;
  languages: string[];
  city: string | null;
  stateOrRegion: string | null;
  country: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  headline: string | null;
  departmentId: string | null;
  rankId: string | null;
  availabilityDate: Date | null;
  expectedSalaryPaise: number | null;
  expectedSalaryCurrency: string;
  expectedSalaryPeriod: string;
  yearsOfExperience: number | null;
  instituteName: string | null;
  courseName: string | null;
  expectedGraduationDate: Date | null;
  vesselTypeIds: string[];
}

describe('Phase 2 Applicant Profile, Lookups, IDOR & PDF (e2e)', () => {
  let app: INestApplication<App>;
  let tokenService: TokenService;

  const departments = [
    { id: 'dept_deck', code: 'DECK', name: 'Deck Department', sortOrder: 10, isActive: true },
    {
      id: 'dept_cadet',
      code: 'CADET_STUDENT',
      name: 'Cadet / Maritime Academy',
      sortOrder: 50,
      isActive: true,
    },
  ];
  const ranks = [
    {
      id: 'rank_master',
      code: 'MASTER',
      name: 'Master / Captain',
      departmentId: 'dept_deck',
      isCadetOrStudent: false,
      sortOrder: 10,
      isActive: true,
    },
    {
      id: 'rank_cadet',
      code: 'DECK_CADET',
      name: 'Deck Cadet',
      departmentId: 'dept_cadet',
      isCadetOrStudent: true,
      sortOrder: 410,
      isActive: true,
    },
  ];
  const vesselTypes = [
    {
      id: 'vt_lng',
      code: 'LNG_LPG_CARRIER',
      name: 'LNG / LPG Gas Carrier',
      category: 'Gas',
      sortOrder: 30,
      isActive: true,
    },
  ];

  const users = new Map<
    string,
    { id: string; role: UserRole; email: string; phone: string | null; isAdminRole: boolean }
  >([
    [
      'user_app_a',
      {
        id: 'user_app_a',
        role: UserRole.APPLICANT,
        email: 'app.a@example.com',
        phone: '+919876543210',
        isAdminRole: false,
      },
    ],
    [
      'user_app_b',
      {
        id: 'user_app_b',
        role: UserRole.APPLICANT,
        email: 'app.b@example.com',
        phone: '+919876543299',
        isAdminRole: false,
      },
    ],
    [
      'user_recruiter',
      {
        id: 'user_recruiter',
        role: UserRole.RECRUITER,
        email: 'recruiter@example.com',
        phone: '+919876543211',
        isAdminRole: false,
      },
    ],
    [
      'user_super',
      {
        id: 'user_super',
        role: UserRole.SUPER_ADMIN,
        email: 'super@example.com',
        phone: null,
        isAdminRole: true,
      },
    ],
  ]);

  const profiles = new Map<string, StoredProfile>();
  const seaServices = new Map<string, StoredSeaService>();
  let seaCounter = 1;

  function hydrateProfile(userId: string) {
    const p = profiles.get(userId);
    if (!p) return null;
    const dept = p.departmentId ? (departments.find((d) => d.id === p.departmentId) ?? null) : null;
    const rank = p.rankId ? (ranks.find((r) => r.id === p.rankId) ?? null) : null;
    const services = [...seaServices.values()]
      .filter((s) => s.profileId === p.id)
      .map((s) => ({
        ...s,
        vesselType: vesselTypes.find((v) => v.id === s.vesselTypeId)!,
        rank: ranks.find((r) => r.id === s.rankId)!,
      }));

    return {
      ...p,
      department: dept ? { id: dept.id, name: dept.name } : null,
      rank: rank ? { id: rank.id, name: rank.name } : null,
      vesselTypes: p.vesselTypeIds.map((vtId) => ({
        vesselType: vesselTypes.find((v) => v.id === vtId)!,
      })),
      seaServices: services,
    };
  }

  const mockDb = {
    session: {
      findUnique: jest.fn(({ where }: { where: { id: string } }) => {
        const sid = where.id;
        const userId = sid.replace('sess_', '');
        const user = users.get(userId);
        if (!user) return Promise.resolve(null);
        return Promise.resolve({
          id: sid,
          userId: user.id,
          isAdminSession: false,
          revokedAt: null,
          expiresAt: new Date(Date.now() + 3600_000),
          lastActivityAt: new Date(),
          user: {
            id: user.id,
            role: user.role,
            status: UserStatus.ACTIVE,
            totpEnabledAt: null,
            roleRef: { name: user.role, isAdminRole: user.isAdminRole },
          },
        });
      }),
    },
    role: {
      findUnique: jest.fn(({ where }: { where: { name: UserRole } }) => {
        const perms =
          where.name === UserRole.APPLICANT
            ? [{ permission: { action: 'read', resource: 'applicant:portal' } }]
            : [];
        return Promise.resolve({ name: where.name, permissions: perms });
      }),
    },
    department: {
      findMany: jest.fn(() => Promise.resolve(departments)),
      findUnique: jest.fn(({ where }: { where: { id: string } }) =>
        Promise.resolve(departments.find((d) => d.id === where.id) ?? null),
      ),
    },
    rank: {
      findMany: jest.fn(() => Promise.resolve(ranks)),
      findUnique: jest.fn(({ where }: { where: { id: string } }) =>
        Promise.resolve(ranks.find((r) => r.id === where.id) ?? null),
      ),
    },
    vesselType: {
      findMany: jest.fn(() => Promise.resolve(vesselTypes)),
      count: jest.fn(({ where }: { where: { id: { in: string[] } } }) =>
        Promise.resolve(vesselTypes.filter((v) => where.id.in.includes(v.id) && v.isActive).length),
      ),
      findUnique: jest.fn(({ where }: { where: { id: string } }) =>
        Promise.resolve(vesselTypes.find((v) => v.id === where.id) ?? null),
      ),
    },
    user: {
      findUnique: jest.fn(({ where }: { where: { id: string } }) => {
        const user = users.get(where.id);
        if (!user) return Promise.resolve(null);
        return Promise.resolve({
          email: user.email,
          phone: user.phone,
          applicantProfile: hydrateProfile(user.id),
        });
      }),
    },
    applicantProfile: {
      findUnique: jest.fn(({ where }: { where: { userId: string } }) => {
        const p = profiles.get(where.userId);
        return Promise.resolve(p ? { id: p.id } : null);
      }),
    },
    seaService: {
      findMany: jest.fn(({ where }: { where: { profileId: string } }) => {
        const items = [...seaServices.values()]
          .filter((s) => s.profileId === where.profileId)
          .map((s) => ({
            ...s,
            vesselType: vesselTypes.find((v) => v.id === s.vesselTypeId)!,
            rank: ranks.find((r) => r.id === s.rankId)!,
          }));
        return Promise.resolve(items);
      }),
      create: jest.fn(({ data }: { data: Omit<StoredSeaService, 'id' | 'createdAt'> }) => {
        const id = `ss_${seaCounter++}`;
        const rec: StoredSeaService = { ...data, id, createdAt: new Date() };
        seaServices.set(id, rec);
        return Promise.resolve({
          ...rec,
          vesselType: vesselTypes.find((v) => v.id === rec.vesselTypeId)!,
          rank: ranks.find((r) => r.id === rec.rankId)!,
        });
      }),
      findUnique: jest.fn(({ where }: { where: { id: string } }) => {
        const s = seaServices.get(where.id);
        if (!s) return Promise.resolve(null);
        const ownerProfile = [...profiles.values()].find((p) => p.id === s.profileId);
        return Promise.resolve({
          ...s,
          profile: { userId: ownerProfile?.userId ?? '' },
        });
      }),
      update: jest.fn(
        ({
          where,
          data,
        }: {
          where: { id: string };
          data: Partial<Omit<StoredSeaService, 'id' | 'profileId' | 'createdAt'>>;
        }) => {
          const existing = seaServices.get(where.id)!;
          const next = { ...existing, ...data };
          seaServices.set(where.id, next);
          return Promise.resolve({
            ...next,
            vesselType: vesselTypes.find((v) => v.id === next.vesselTypeId)!,
            rank: ranks.find((r) => r.id === next.rankId)!,
          });
        },
      ),
      delete: jest.fn(({ where }: { where: { id: string } }) => {
        const existing = seaServices.get(where.id);
        seaServices.delete(where.id);
        return Promise.resolve(existing);
      }),
    },
    $transaction: jest.fn(async (cb: (tx: unknown) => Promise<unknown>) => {
      let currentVesselIds: string[] = [];
      const tx = {
        applicantProfile: {
          upsert: ({
            where,
            create,
            update,
          }: {
            where: { userId: string };
            create: Omit<StoredProfile, 'id' | 'vesselTypeIds'>;
            update: Omit<StoredProfile, 'id' | 'userId' | 'vesselTypeIds'>;
          }) => {
            const existing = profiles.get(where.userId);
            if (existing) {
              const updated: StoredProfile = { ...existing, ...update };
              profiles.set(where.userId, updated);
              return Promise.resolve({ id: updated.id });
            }
            const created: StoredProfile = {
              ...create,
              id: `prof_${where.userId}`,
              vesselTypeIds: [],
            };
            profiles.set(where.userId, created);
            return Promise.resolve({ id: created.id });
          },
        },
        applicantProfileVesselType: {
          deleteMany: ({ where }: { where: { profileId: string } }) => {
            const prof = [...profiles.values()].find((p) => p.id === where.profileId);
            if (prof) prof.vesselTypeIds = [];
            return Promise.resolve({ count: 0 });
          },
          createMany: ({ data }: { data: Array<{ profileId: string; vesselTypeId: string }> }) => {
            currentVesselIds = data.map((d) => d.vesselTypeId);
            const prof = [...profiles.values()].find((p) => p.id === data[0]?.profileId);
            if (prof) prof.vesselTypeIds = currentVesselIds;
            return Promise.resolve({ count: currentVesselIds.length });
          },
        },
      };
      return cb(tx);
    }),
  };

  beforeAll(async () => {
    process.env['NODE_ENV'] = 'test';
    process.env['DATABASE_URL'] =
      'postgresql://user:pass@ep-demo-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require';
    process.env['REDIS_URL'] = 'redis://127.0.0.1:6379';
    process.env['JWT_ACCESS_SECRET'] ||= randomBytes(32).toString('hex');
    process.env['JWT_REFRESH_SECRET'] ||= randomBytes(32).toString('hex');
    process.env['OTP_HMAC_SECRET'] ||= randomBytes(32).toString('hex');
    process.env['TOTP_ENCRYPTION_KEY'] ||= randomBytes(32).toString('hex');
    process.env['CSRF_SECRET'] ||= randomBytes(32).toString('hex');

    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, validate: validateApiEnv }),
        PrismaModule,
        LookupsModule,
        ProfilesModule,
      ],
      providers: [
        TokenService,
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: APP_GUARD, useClass: RbacGuard },
      ],
    })
      .overrideProvider(PrismaService)
      .useValue({ db: mockDb })
      .compile();

    app = moduleRef.createNestApplication();
    configureAppPipeline(app);
    await app.init();

    tokenService = moduleRef.get(TokenService);
  });

  afterAll(async () => {
    await app.close();
  });

  function bearerFor(userId: string, role: UserRole): string {
    return tokenService.signAccessToken({
      sub: userId,
      sid: `sess_${userId}`,
      role,
      aud: 'public',
    });
  }

  it('serves DB-backed lookup options without authentication', async () => {
    const res = await request(app.getHttpServer()).get('/v1/lookups/profile-options').expect(200);

    const body = res.body as {
      data: { departments: Array<{ code: string }>; ranks: unknown[]; vesselTypes: unknown[] };
    };
    expect(body.data.departments.map((d) => d.code)).toContain('DECK');
    expect(body.data.ranks).toHaveLength(2);
    expect(body.data.vesselTypes).toHaveLength(1);
  });

  it('enforces 401 unauthenticated and 403 non-applicant role checks on applicant profile routes', async () => {
    await request(app.getHttpServer()).get('/v1/applicants/me/profile').expect(401);

    await request(app.getHttpServer())
      .get('/v1/applicants/me/profile')
      .set('Authorization', `Bearer ${bearerFor('user_recruiter', UserRole.RECRUITER)}`)
      .expect(403);

    await request(app.getHttpServer())
      .get('/v1/applicants/me/profile')
      .set('Authorization', `Bearer ${bearerFor('user_super', UserRole.SUPER_ADMIN)}`)
      .expect(403);
  });

  it('validates seafarer/student modes, performs sea-service CRUD, blocks cross-user IDOR, and exports PDF', async () => {
    const appAToken = bearerFor('user_app_a', UserRole.APPLICANT);
    const appBToken = bearerFor('user_app_b', UserRole.APPLICANT);

    // Invalid seafarer without department/rank -> 400
    await request(app.getHttpServer())
      .put('/v1/applicants/me/profile')
      .set('Authorization', `Bearer ${appAToken}`)
      .send({
        isStudent: false,
        fullName: 'Capt. Vikram Rao',
        nationality: 'Indian',
        languages: ['English', 'Hindi'],
      })
      .expect(400);

    // Valid seafarer profile upsert
    const putRes = await request(app.getHttpServer())
      .put('/v1/applicants/me/profile')
      .set('Authorization', `Bearer ${appAToken}`)
      .send({
        isStudent: false,
        fullName: 'Capt. Vikram Rao',
        nationality: 'Indian',
        languages: ['English', 'Hindi'],
        city: 'Mumbai',
        country: 'India',
        contactEmail: 'app.a@example.com',
        contactPhone: '+919876543210',
        headline: 'Master Mariner experienced on LNG tankers',
        departmentId: 'dept_deck',
        rankId: 'rank_master',
        vesselTypeIds: ['vt_lng'],
        availabilityDate: '2026-12-20',
        expectedSalaryPaise: 45000000,
        yearsOfExperience: 12,
      })
      .expect(200);

    const profileBody = putRes.body as {
      data: { profile: { contactPhone: string; expectedSalaryCurrency: string } };
    };
    expect(profileBody.data.profile.contactPhone).toBe('+919876543210');
    expect(profileBody.data.profile.expectedSalaryCurrency).toBe('INR');

    // Sea service invalid date range -> 400
    await request(app.getHttpServer())
      .post('/v1/applicants/me/sea-services')
      .set('Authorization', `Bearer ${appAToken}`)
      .send({
        vesselName: 'MV Sagar LNG',
        vesselTypeId: 'vt_lng',
        rankId: 'rank_master',
        companyName: 'Oceanic Crewing Pvt Ltd',
        fromDate: '2025-05-01',
        toDate: '2024-01-01',
      })
      .expect(400);

    // Create valid sea service
    const ssCreate = await request(app.getHttpServer())
      .post('/v1/applicants/me/sea-services')
      .set('Authorization', `Bearer ${appAToken}`)
      .send({
        vesselName: 'MV Sagar LNG',
        vesselTypeId: 'vt_lng',
        rankId: 'rank_master',
        companyName: 'Oceanic Crewing Pvt Ltd',
        fromDate: '2024-01-10',
        toDate: '2025-02-20',
      })
      .expect(201);
    const seaServiceId = (ssCreate.body as { data: { id: string } }).data.id;

    // Cross-user IDOR attempt by Applicant B -> 403 Forbidden
    await request(app.getHttpServer())
      .patch(`/v1/applicants/me/sea-services/${seaServiceId}`)
      .set('Authorization', `Bearer ${appBToken}`)
      .send({ vesselName: 'Tampered Vessel' })
      .expect(403);

    await request(app.getHttpServer())
      .delete(`/v1/applicants/me/sea-services/${seaServiceId}`)
      .set('Authorization', `Bearer ${appBToken}`)
      .expect(403);

    // Applicant A updates own sea service -> 200
    const ssUpdate = await request(app.getHttpServer())
      .patch(`/v1/applicants/me/sea-services/${seaServiceId}`)
      .set('Authorization', `Bearer ${appAToken}`)
      .send({ vesselName: 'MV Sagar Horizon' })
      .expect(200);
    expect((ssUpdate.body as { data: { vesselName: string } }).data.vesselName).toBe(
      'MV Sagar Horizon',
    );

    // Summary endpoint + PDF export
    const summaryRes = await request(app.getHttpServer())
      .get('/v1/applicants/me/summary')
      .set('Authorization', `Bearer ${appAToken}`)
      .expect(200);
    const summaryData = (
      summaryRes.body as {
        data: { whoTheyAre: { fullName: string }; whereTheyApplied: unknown[] };
      }
    ).data;
    expect(summaryData.whoTheyAre.fullName).toBe('Capt. Vikram Rao');
    expect(summaryData.whereTheyApplied).toEqual([]);

    const pdfRes = await request(app.getHttpServer())
      .get('/v1/applicants/me/summary/pdf')
      .set('Authorization', `Bearer ${appAToken}`)
      .buffer(true)
      .parse((res, cb) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      })
      .expect(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');
    expect((pdfRes.body as Buffer).toString('utf8')).toContain('%PDF-1.4');
    expect((pdfRes.body as Buffer).toString('utf8')).toContain('Capt. Vikram Rao');

    // Delete sea service -> 200
    await request(app.getHttpServer())
      .delete(`/v1/applicants/me/sea-services/${seaServiceId}`)
      .set('Authorization', `Bearer ${appAToken}`)
      .expect(200);

    // Switch Applicant B to Student / Cadet mode
    await request(app.getHttpServer())
      .put('/v1/applicants/me/profile')
      .set('Authorization', `Bearer ${appBToken}`)
      .send({
        isStudent: true,
        fullName: 'Cadet Rohan Kulkarni',
        nationality: 'Indian',
        languages: ['English', 'Marathi'],
        instituteName: 'Tolani Maritime Institute',
        courseName: 'B.Tech Marine Engineering',
        expectedGraduationDate: '2027-06-15',
      })
      .expect(200);
  });
});
