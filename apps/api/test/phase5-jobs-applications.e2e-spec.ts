import { randomBytes } from 'node:crypto';
import { type INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import {
  type ApplicantApplicationStatus,
  CompanyMemberRole,
  CompanyVerificationStatus,
  type JobStatus,
  type RecruiterApplicationStage,
  ROLE_SEED_DEFINITIONS,
  UserRole,
  UserStatus,
} from '@maritime/db';
import request from 'supertest';
import { type App } from 'supertest/types';
import { ApplicationsModule } from '../src/applications/applications.module';
import { configureAppPipeline } from '../src/app-bootstrap';
import { AuditModule } from '../src/audit/audit.module';
import { AuthModule } from '../src/auth/auth.module';
import { JwtAuthGuard } from '../src/auth/guards/jwt-auth.guard';
import { RbacGuard } from '../src/auth/guards/rbac.guard';
import { TokenService } from '../src/auth/tokens/token.service';
import { CompaniesModule } from '../src/companies/companies.module';
import { validateApiEnv } from '../src/config/env.config';
import { JobsModule } from '../src/jobs/jobs.module';
import { ProfilesModule } from '../src/profiles/profiles.module';
import { PrismaModule } from '../src/prisma/prisma.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { EMAIL_PROVIDER } from '../src/providers/email/email-provider.interface';
import { FakeEmailProvider } from '../src/providers/email/fake-email.provider';
import { ProvidersModule } from '../src/providers/providers.module';
import { FakeSmsProvider } from '../src/providers/sms/fake-sms.provider';
import { SMS_PROVIDER } from '../src/providers/sms/sms-provider.interface';
import { RedisModule } from '../src/redis/redis.module';
import { RedisService } from '../src/redis/redis.service';
import { StorageModule } from '../src/storage/storage.module';

describe('Phase 5 Jobs and Applications End-to-End Flow & Security Matrix (e2e)', () => {
  let app: INestApplication<App>;
  let tokenService: TokenService;

  interface UserRow {
    id: string;
    role: UserRole;
    email: string;
    phone: string | null;
    status: UserStatus;
    totpEnabledAt: Date | null;
    isAdminRole: boolean;
  }

  interface JobRow {
    id: string;
    companyId: string;
    createdByUserId: string;
    title: string;
    rankId: string;
    vesselTypeId: string;
    location: string;
    salaryMinPaise: number;
    salaryMaxPaise: number | null;
    salaryCurrency: string;
    salaryPeriod: string;
    joinDate: Date;
    durationMonths: number;
    requiredDocuments: string[];
    description: string | null;
    status: JobStatus;
    createdAt: Date;
    updatedAt: Date;
  }

  interface ApplicationRow {
    id: string;
    jobId: string;
    applicantUserId: string;
    recruiterStage: RecruiterApplicationStage;
    applicantStatus: ApplicantApplicationStatus;
    attachedDocumentLabels: string[];
    recruiterNotes: string | null;
    tags: string[];
    viewedAt: Date | null;
    withdrawnAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  }

  interface HistoryRow {
    id: string;
    applicationId: string;
    recruiterStage: RecruiterApplicationStage;
    applicantStatus: ApplicantApplicationStatus;
    changedByUserId: string | null;
    note: string | null;
    createdAt: Date;
  }

  const users: UserRow[] = [
    {
      id: 'recruiter-verified',
      role: UserRole.COMPANY_ADMIN,
      email: 'verified.recruiter@pacific.example.com',
      phone: '+919800000101',
      status: UserStatus.ACTIVE,
      totpEnabledAt: null,
      isAdminRole: false,
    },
    {
      id: 'recruiter-pending',
      role: UserRole.COMPANY_ADMIN,
      email: 'pending.recruiter@unverified.example.com',
      phone: '+919800000102',
      status: UserStatus.ACTIVE,
      totpEnabledAt: null,
      isAdminRole: false,
    },
    {
      id: 'recruiter-other-co',
      role: UserRole.COMPANY_ADMIN,
      email: 'other.recruiter@atlantic.example.com',
      phone: '+919800000103',
      status: UserStatus.ACTIVE,
      totpEnabledAt: null,
      isAdminRole: false,
    },
    {
      id: 'applicant-with-profile',
      role: UserRole.APPLICANT,
      email: 'chief.officer@example.com',
      phone: '+919800000201',
      status: UserStatus.ACTIVE,
      totpEnabledAt: null,
      isAdminRole: false,
    },
    {
      id: 'applicant-other',
      role: UserRole.APPLICANT,
      email: 'second.officer@example.com',
      phone: '+919800000202',
      status: UserStatus.ACTIVE,
      totpEnabledAt: null,
      isAdminRole: false,
    },
    {
      id: 'applicant-no-profile',
      role: UserRole.APPLICANT,
      email: 'noprofile@example.com',
      phone: '+919800000203',
      status: UserStatus.ACTIVE,
      totpEnabledAt: null,
      isAdminRole: false,
    },
  ];

  const companies = [
    {
      id: 'co-verified',
      legalName: 'Pacific Shipping Lines Pvt Ltd',
      verificationStatus: CompanyVerificationStatus.VERIFIED,
    },
    {
      id: 'co-pending',
      legalName: 'Pending Maritime Crewing Ltd',
      verificationStatus: CompanyVerificationStatus.PENDING,
    },
    {
      id: 'co-other-verified',
      legalName: 'Atlantic Bulk Carriers Ltd',
      verificationStatus: CompanyVerificationStatus.VERIFIED,
    },
  ];

  const memberships = [
    {
      id: 'mem-1',
      companyId: 'co-verified',
      userId: 'recruiter-verified',
      memberRole: CompanyMemberRole.COMPANY_ADMIN,
    },
    {
      id: 'mem-2',
      companyId: 'co-pending',
      userId: 'recruiter-pending',
      memberRole: CompanyMemberRole.COMPANY_ADMIN,
    },
    {
      id: 'mem-3',
      companyId: 'co-other-co',
      userId: 'recruiter-other-co',
      memberRole: CompanyMemberRole.COMPANY_ADMIN,
    },
  ];
  // Fix membership 3 companyId reference cleanly
  memberships[2]!.companyId = 'co-other-verified';

  const departments = [{ id: 'dept-deck', name: 'Deck', isActive: true }];
  const ranks = [
    { id: 'rank-co', name: 'Chief Officer', departmentId: 'dept-deck', isActive: true },
    { id: 'rank-2o', name: 'Second Officer', departmentId: 'dept-deck', isActive: true },
  ];
  const vesselTypes = [
    { id: 'vt-tanker', code: 'OIL_TANKER', name: 'Oil Tanker', category: 'Tanker', isActive: true },
    {
      id: 'vt-bulk',
      code: 'BULK_CARRIER',
      name: 'Bulk Carrier',
      category: 'Dry Cargo',
      isActive: true,
    },
  ];

  const profiles = [
    {
      id: 'prof-1',
      userId: 'applicant-with-profile',
      isStudent: false,
      fullName: 'Capt. Vikram Menon',
      dateOfBirth: new Date('1988-05-12'),
      nationality: 'Indian',
      languages: ['English', 'Malayalam'],
      city: 'Kochi',
      stateOrRegion: 'Kerala',
      country: 'India',
      contactEmail: 'vikram.direct@example.com',
      contactPhone: '+919800000201',
      headline: 'Chief Officer - VLCC & MR Tankers',
      departmentId: 'dept-deck',
      rankId: 'rank-co',
      availabilityDate: new Date('2026-07-01'),
      expectedSalaryPaise: 55000000,
      expectedSalaryCurrency: 'INR',
      expectedSalaryPeriod: 'MONTHLY',
      yearsOfExperience: 9,
      instituteName: null,
      courseName: null,
      expectedGraduationDate: null,
    },
    {
      id: 'prof-2',
      userId: 'applicant-other',
      isStudent: false,
      fullName: 'Arjun Nair',
      dateOfBirth: new Date('1994-03-01'),
      nationality: 'Indian',
      languages: ['English', 'Hindi'],
      city: 'Mumbai',
      stateOrRegion: 'Maharashtra',
      country: 'India',
      contactEmail: 'arjun@example.com',
      contactPhone: '+919800000202',
      headline: 'Second Officer',
      departmentId: 'dept-deck',
      rankId: 'rank-2o',
      availabilityDate: new Date('2026-07-10'),
      expectedSalaryPaise: 32000000,
      expectedSalaryCurrency: 'INR',
      expectedSalaryPeriod: 'MONTHLY',
      yearsOfExperience: 4,
      instituteName: null,
      courseName: null,
      expectedGraduationDate: null,
    },
  ];

  const jobs: JobRow[] = [];
  const applications: ApplicationRow[] = [];
  const histories: HistoryRow[] = [];
  let seq = 1;
  const nextId = (prefix: string) => `${prefix}-${seq++}`;

  function hydrateJob(job: JobRow) {
    const company = companies.find((c) => c.id === job.companyId)!;
    const rank = ranks.find((r) => r.id === job.rankId)!;
    const department = departments.find((d) => d.id === rank.departmentId)!;
    const vesselType = vesselTypes.find((v) => v.id === job.vesselTypeId)!;
    const applicationsCount = applications.filter((a) => a.jobId === job.id).length;
    return {
      ...job,
      company: { id: company.id, legalName: company.legalName },
      rank: { id: rank.id, name: rank.name, department: { name: department.name } },
      vesselType: { id: vesselType.id, name: vesselType.name },
      _count: { applications: applicationsCount },
    };
  }

  function hydrateApplication(appRow: ApplicationRow) {
    const job = jobs.find((j) => j.id === appRow.jobId)!;
    const company = companies.find((c) => c.id === job.companyId)!;
    const rank = ranks.find((r) => r.id === job.rankId)!;
    const vesselType = vesselTypes.find((v) => v.id === job.vesselTypeId)!;
    const applicant = users.find((u) => u.id === appRow.applicantUserId)!;
    const profile = profiles.find((p) => p.userId === applicant.id) ?? null;
    const appHistory = histories
      .filter((h) => h.applicationId === appRow.id)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

    return {
      ...appRow,
      job: {
        id: job.id,
        companyId: job.companyId,
        title: job.title,
        location: job.location,
        salaryMinPaise: job.salaryMinPaise,
        salaryMaxPaise: job.salaryMaxPaise,
        joinDate: job.joinDate,
        durationMonths: job.durationMonths,
        company: { legalName: company.legalName },
        rank: { name: rank.name },
        vesselType: { name: vesselType.name },
      },
      applicant: {
        id: applicant.id,
        email: applicant.email,
        phone: applicant.phone,
        applicantProfile: profile
          ? {
              ...profile,
              rank: profile.rankId
                ? { name: ranks.find((r) => r.id === profile.rankId)!.name }
                : null,
              seaServices: [],
            }
          : null,
      },
      statusHistory: appHistory,
    };
  }

  function filterJobs(where: { AND?: Array<Record<string, unknown>>; companyId?: string }) {
    return jobs.filter((job) => {
      if (where.companyId && job.companyId !== where.companyId) return false;
      const company = companies.find((c) => c.id === job.companyId)!;
      for (const cond of where.AND ?? []) {
        if (cond.status && job.status !== cond.status) return false;
        if (cond.company) {
          const expectedStatus = (cond.company as { verificationStatus?: string })
            .verificationStatus;
          if (expectedStatus && company.verificationStatus !== expectedStatus) return false;
        }
        if (cond.rankId && job.rankId !== cond.rankId) return false;
        if (cond.vesselTypeId && job.vesselTypeId !== cond.vesselTypeId) return false;
        if (cond.durationMonths) {
          const lte = (cond.durationMonths as { lte?: number }).lte;
          if (lte !== undefined && job.durationMonths > lte) return false;
        }
        if (cond.location) {
          const contains = (cond.location as { contains?: string }).contains?.toLowerCase() ?? '';
          if (!job.location.toLowerCase().includes(contains)) return false;
        }
        if (cond.salaryMinPaise) {
          const lte = (cond.salaryMinPaise as { lte?: number }).lte;
          if (lte !== undefined && job.salaryMinPaise > lte) return false;
        }
        if (cond.joinDate) {
          const range = cond.joinDate as { gte?: Date; lte?: Date };
          if (range.gte && job.joinDate < range.gte) return false;
          if (range.lte && job.joinDate > range.lte) return false;
        }
        if (Array.isArray(cond.OR)) {
          const matchesSalaryOrSearch = cond.OR.some((orClause: Record<string, unknown>) => {
            if (orClause.salaryMaxPaise) {
              const gte = (orClause.salaryMaxPaise as { gte?: number }).gte ?? 0;
              return job.salaryMaxPaise !== null && job.salaryMaxPaise >= gte;
            }
            if ('salaryMaxPaise' in orClause && orClause.salaryMaxPaise === null) {
              const minCond = orClause.salaryMinPaise as { gte?: number } | undefined;
              return job.salaryMaxPaise === null && job.salaryMinPaise >= (minCond?.gte ?? 0);
            }
            if (orClause.title) {
              const q = (orClause.title as { contains?: string }).contains?.toLowerCase() ?? '';
              return (
                job.title.toLowerCase().includes(q) ||
                job.location.toLowerCase().includes(q) ||
                company.legalName.toLowerCase().includes(q)
              );
            }
            return false;
          });
          if (!matchesSalaryOrSearch) return false;
        }
      }
      return true;
    });
  }

  const fakeDbModels = {
    user: {
      findUnique: ({ where }: { where: { id?: string } }) => {
        const u = users.find((row) => row.id === where.id);
        if (!u) return Promise.resolve(null);
        const roleDef = ROLE_SEED_DEFINITIONS.find((d) => d.name === u.role);
        const profile = profiles.find((p) => p.userId === u.id) ?? null;
        return Promise.resolve({
          ...u,
          roleRef: {
            isAdminRole: u.isAdminRole,
            permissions: (roleDef?.permissions ?? []).map(([action, resource]) => ({
              permission: { action, resource },
            })),
          },
          applicantProfile: profile
            ? {
                ...profile,
                department: profile.departmentId
                  ? (departments.find((d) => d.id === profile.departmentId) ?? null)
                  : null,
                rank: profile.rankId ? (ranks.find((r) => r.id === profile.rankId) ?? null) : null,
                vesselTypes: [],
                seaServices: [],
              }
            : null,
        });
      },
    },
    session: {
      findUnique: ({ where }: { where: { id: string } }) => {
        const userId = where.id.replace(/^pub_/, '');
        const u = users.find((row) => row.id === userId);
        if (!u) return Promise.resolve(null);
        return Promise.resolve({
          id: where.id,
          userId: u.id,
          isAdminSession: false,
          revokedAt: null,
          expiresAt: new Date(Date.now() + 3600_000),
          lastActivityAt: new Date(),
          user: {
            id: u.id,
            role: u.role,
            status: u.status,
            totpEnabledAt: u.totpEnabledAt,
            roleRef: { name: u.role, isAdminRole: u.isAdminRole },
          },
        });
      },
    },
    role: {
      findUnique: ({ where }: { where: { name: UserRole } }) => {
        const def = ROLE_SEED_DEFINITIONS.find((r) => r.name === where.name);
        return Promise.resolve({
          name: where.name,
          permissions: (def?.permissions ?? []).map(([action, resource]) => ({
            permission: { action, resource },
          })),
        });
      },
    },
    companyMember: {
      findUnique: ({ where }: { where: { userId: string } }) => {
        const m = memberships.find((row) => row.userId === where.userId);
        if (!m) return Promise.resolve(null);
        const company = companies.find((c) => c.id === m.companyId)!;
        return Promise.resolve({ ...m, company });
      },
    },
    rank: {
      findUnique: ({ where }: { where: { id: string } }) =>
        Promise.resolve(ranks.find((r) => r.id === where.id) ?? null),
    },
    vesselType: {
      findUnique: ({ where }: { where: { id: string } }) =>
        Promise.resolve(vesselTypes.find((v) => v.id === where.id) ?? null),
    },
    applicantProfile: {
      findUnique: ({ where }: { where: { userId: string } }) =>
        Promise.resolve(profiles.find((p) => p.userId === where.userId) ?? null),
    },
    job: {
      create: ({ data }: { data: Omit<JobRow, 'id' | 'createdAt' | 'updatedAt'> }) => {
        const now = new Date();
        const created: JobRow = { ...data, id: nextId('job'), createdAt: now, updatedAt: now };
        jobs.push(created);
        return Promise.resolve(hydrateJob(created));
      },
      findUnique: ({ where }: { where: { id: string } }) => {
        const row = jobs.find((j) => j.id === where.id);
        return Promise.resolve(row ? hydrateJob(row) : null);
      },
      findFirst: ({
        where,
      }: {
        where: {
          id: string;
          status: JobStatus;
          company: { verificationStatus: CompanyVerificationStatus };
        };
      }) => {
        const row = jobs.find((j) => {
          const c = companies.find((co) => co.id === j.companyId);
          return (
            j.id === where.id &&
            j.status === where.status &&
            c?.verificationStatus === where.company.verificationStatus
          );
        });
        return Promise.resolve(row ? hydrateJob(row) : null);
      },
      findMany: ({
        where,
        skip = 0,
        take = 20,
      }: {
        where: Record<string, unknown>;
        skip?: number;
        take?: number;
      }) =>
        Promise.resolve(
          filterJobs(where)
            .slice(skip, skip + take)
            .map(hydrateJob),
        ),
      count: ({ where }: { where: Record<string, unknown> }) =>
        Promise.resolve(filterJobs(where).length),
      update: ({ where, data }: { where: { id: string }; data: Partial<JobRow> }) => {
        const row = jobs.find((j) => j.id === where.id)!;
        Object.assign(row, data, { updatedAt: new Date() });
        return Promise.resolve(hydrateJob(row));
      },
    },
    application: {
      findUnique: ({
        where,
      }: {
        where: { id?: string; jobId_applicantUserId?: { jobId: string; applicantUserId: string } };
      }) => {
        const row = where.id
          ? applications.find((a) => a.id === where.id)
          : applications.find(
              (a) =>
                a.jobId === where.jobId_applicantUserId?.jobId &&
                a.applicantUserId === where.jobId_applicantUserId?.applicantUserId,
            );
        return Promise.resolve(row ? hydrateApplication(row) : null);
      },
      findUniqueOrThrow: ({ where }: { where: { id: string } }) => {
        const row = applications.find((a) => a.id === where.id)!;
        return Promise.resolve(hydrateApplication(row));
      },
      findMany: ({
        where,
        skip = 0,
        take = 20,
      }: {
        where: {
          applicantUserId?: string;
          jobId?: string;
          recruiterStage?: RecruiterApplicationStage;
        };
        skip?: number;
        take?: number;
      }) =>
        Promise.resolve(
          applications
            .filter((a) => {
              if (where.applicantUserId && a.applicantUserId !== where.applicantUserId)
                return false;
              if (where.jobId && a.jobId !== where.jobId) return false;
              if (where.recruiterStage && a.recruiterStage !== where.recruiterStage) return false;
              return true;
            })
            .slice(skip, skip + take)
            .map(hydrateApplication),
        ),
      count: ({
        where,
      }: {
        where: { jobId?: string; recruiterStage?: RecruiterApplicationStage };
      }) =>
        Promise.resolve(
          applications.filter((a) => {
            if (where.jobId && a.jobId !== where.jobId) return false;
            if (where.recruiterStage && a.recruiterStage !== where.recruiterStage) return false;
            return true;
          }).length,
        ),
      create: ({
        data,
      }: {
        data: Omit<
          ApplicationRow,
          'id' | 'recruiterNotes' | 'viewedAt' | 'withdrawnAt' | 'createdAt' | 'updatedAt'
        >;
      }) => {
        const now = new Date();
        const created: ApplicationRow = {
          ...data,
          id: nextId('app'),
          recruiterNotes: null,
          viewedAt: null,
          withdrawnAt: null,
          createdAt: now,
          updatedAt: now,
        };
        applications.push(created);
        return Promise.resolve(hydrateApplication(created));
      },
      update: ({ where, data }: { where: { id: string }; data: Partial<ApplicationRow> }) => {
        const row = applications.find((a) => a.id === where.id)!;
        Object.assign(row, data, { updatedAt: new Date() });
        return Promise.resolve(hydrateApplication(row));
      },
    },
    applicationStatusHistory: {
      create: ({ data }: { data: Omit<HistoryRow, 'id' | 'createdAt'> }) => {
        const created: HistoryRow = {
          ...data,
          id: nextId('hist'),
          createdAt: new Date(),
        };
        histories.push(created);
        return Promise.resolve(created);
      },
    },
  };

  const fakeDb = {
    ...fakeDbModels,
    $transaction: <T>(fn: (tx: typeof fakeDbModels) => Promise<T>): Promise<T> => fn(fakeDbModels),
  };

  const fakeRedis = {
    getClient: () => ({}),
    ping: () => Promise.resolve(true),
    incrWithExpiry: () => Promise.resolve(1),
    get: () => Promise.resolve(null),
    set: () => Promise.resolve(undefined),
    del: () => Promise.resolve(undefined),
  };

  let verifiedRecruiterToken: string;
  let pendingRecruiterToken: string;
  let otherRecruiterToken: string;
  let applicantToken: string;
  let otherApplicantToken: string;
  let noProfileApplicantToken: string;

  beforeAll(async () => {
    const testSecret = randomBytes(32).toString('hex');
    const mockPrismaProvider = {
      db: fakeDb,
      onModuleInit: () => Promise.resolve(undefined),
      onModuleDestroy: () => Promise.resolve(undefined),
    };

    const testingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          validate: (raw) =>
            validateApiEnv({
              ...raw,
              NODE_ENV: 'test',
              DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/maritime_test',
              DATABASE_URL_UNPOOLED: 'postgresql://postgres:postgres@localhost:5432/maritime_test',
              REDIS_URL: 'redis://localhost:6379',
              JWT_ACCESS_SECRET: testSecret,
              JWT_REFRESH_SECRET: testSecret,
              CSRF_SECRET: testSecret,
              OTP_HMAC_SECRET: testSecret,
              TOTP_ENCRYPTION_KEY: testSecret,
              ADMIN_MFA_CHALLENGE_SECRET: testSecret,
              ADMIN_SESSION_SECRET: testSecret,
              DEV_AUTH_DUMMY_MODE: 'true',
              CORS_ORIGINS: 'http://localhost:3000,http://localhost:3002',
            }),
        }),
        PrismaModule,
        RedisModule,
        ProvidersModule,
        StorageModule,
        AuditModule,
        AuthModule,
        CompaniesModule,
        ProfilesModule,
        JobsModule,
        ApplicationsModule,
      ],
      providers: [
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: APP_GUARD, useClass: RbacGuard },
      ],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrismaProvider)
      .overrideProvider(RedisService)
      .useValue(fakeRedis)
      .overrideProvider(EMAIL_PROVIDER)
      .useClass(FakeEmailProvider)
      .overrideProvider(SMS_PROVIDER)
      .useClass(FakeSmsProvider)
      .compile();

    app = testingModule.createNestApplication();
    configureAppPipeline(app);
    await app.init();

    tokenService = app.get(TokenService);
    verifiedRecruiterToken = tokenService.signAccessToken({
      sub: 'recruiter-verified',
      sid: 'pub_recruiter-verified',
      role: UserRole.COMPANY_ADMIN,
      aud: 'public',
    });
    pendingRecruiterToken = tokenService.signAccessToken({
      sub: 'recruiter-pending',
      sid: 'pub_recruiter-pending',
      role: UserRole.COMPANY_ADMIN,
      aud: 'public',
    });
    otherRecruiterToken = tokenService.signAccessToken({
      sub: 'recruiter-other-co',
      sid: 'pub_recruiter-other-co',
      role: UserRole.COMPANY_ADMIN,
      aud: 'public',
    });
    applicantToken = tokenService.signAccessToken({
      sub: 'applicant-with-profile',
      sid: 'pub_applicant-with-profile',
      role: UserRole.APPLICANT,
      aud: 'public',
    });
    otherApplicantToken = tokenService.signAccessToken({
      sub: 'applicant-other',
      sid: 'pub_applicant-other',
      role: UserRole.APPLICANT,
      aud: 'public',
    });
    noProfileApplicantToken = tokenService.signAccessToken({
      sub: 'applicant-no-profile',
      sid: 'pub_applicant-no-profile',
      role: UserRole.APPLICANT,
      aud: 'public',
    });
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('blocks unverified companies and non-recruiters from posting jobs, then completes full end-to-end apply and pipeline flow', async () => {
    const bodyOf = <T>(res: request.Response): T => res.body as T;

    // 1. Unverified company and applicant cannot post jobs
    const blockedUnverified = await request(app.getHttpServer())
      .post('/v1/recruiter/jobs')
      .set('Authorization', `Bearer ${pendingRecruiterToken}`)
      .send({
        title: 'Master Mariner - LNG',
        rankId: 'rank-co',
        vesselTypeId: 'vt-tanker',
        location: 'Chennai, India',
        salaryMinPaise: 70000000,
        joinDate: '2026-08-01',
        durationMonths: 4,
        requiredDocuments: ['Passport', 'CDC'],
      })
      .expect(403);
    expect(bodyOf<{ error: { code: string } }>(blockedUnverified).error.code).toBe(
      'COMPANY_NOT_VERIFIED',
    );

    await request(app.getHttpServer())
      .post('/v1/recruiter/jobs')
      .set('Authorization', `Bearer ${applicantToken}`)
      .send({
        title: 'Blocked Applicant Post',
        rankId: 'rank-co',
        vesselTypeId: 'vt-tanker',
        location: 'Kochi, India',
        salaryMinPaise: 30000000,
        joinDate: '2026-08-01',
        durationMonths: 4,
        requiredDocuments: ['Passport'],
      })
      .expect(403);

    // 2. Verified company creates a job, edits it, pauses it, then reopens it
    const createdJobRes = await request(app.getHttpServer())
      .post('/v1/recruiter/jobs')
      .set('Authorization', `Bearer ${verifiedRecruiterToken}`)
      .send({
        title: 'Chief Officer - MR Oil Tanker',
        rankId: 'rank-co',
        vesselTypeId: 'vt-tanker',
        location: 'Mumbai, India',
        salaryMinPaise: 55000000,
        salaryMaxPaise: 62000000,
        joinDate: '2026-07-15',
        durationMonths: 6,
        requiredDocuments: ['Passport', 'CDC', 'COC'],
        description: 'Coastal and Persian Gulf product tanker rotation.',
      })
      .expect(201);
    const createdJob = bodyOf<{ data: { id: string; location: string; status: string } }>(
      createdJobRes,
    ).data;
    const jobId = createdJob.id;
    expect(createdJob.location).toBe('Mumbai, India');
    expect(createdJob.status).toBe('OPEN');

    // Pause hides job from public search; Reopen brings it back
    await request(app.getHttpServer())
      .patch(`/v1/recruiter/jobs/${jobId}/status`)
      .set('Authorization', `Bearer ${verifiedRecruiterToken}`)
      .send({ status: 'PAUSED' })
      .expect(200);

    const pausedSearch = await request(app.getHttpServer()).get('/v1/jobs').expect(200);
    expect(bodyOf<{ data: { items: unknown[] } }>(pausedSearch).data.items).toHaveLength(0);

    await request(app.getHttpServer())
      .patch(`/v1/recruiter/jobs/${jobId}/status`)
      .set('Authorization', `Bearer ${verifiedRecruiterToken}`)
      .send({ status: 'OPEN' })
      .expect(200);

    // 3. Filtered public search hits the open verified job
    const searchMatch = await request(app.getHttpServer())
      .get('/v1/jobs')
      .query({
        rankId: 'rank-co',
        vesselTypeId: 'vt-tanker',
        minSalaryPaise: 50000000,
        maxDurationMonths: 6,
        location: 'Mumbai',
      })
      .expect(200);
    const searchItems = bodyOf<{ data: { items: Array<{ id: string }> } }>(searchMatch).data.items;
    expect(searchItems).toHaveLength(1);
    expect(searchItems[0]?.id).toBe(jobId);

    const searchMiss = await request(app.getHttpServer())
      .get('/v1/jobs')
      .query({ location: 'Singapore' })
      .expect(200);
    expect(bodyOf<{ data: { items: unknown[] } }>(searchMiss).data.items).toHaveLength(0);

    // 4. Applicant without completed profile cannot apply; with profile applies once cleanly
    const noProfileApply = await request(app.getHttpServer())
      .post(`/v1/jobs/${jobId}/apply`)
      .set('Authorization', `Bearer ${noProfileApplicantToken}`)
      .send({ attachedDocumentLabels: ['Passport'] })
      .expect(400);
    expect(bodyOf<{ error: { code: string } }>(noProfileApply).error.code).toBe(
      'APPLICANT_PROFILE_REQUIRED',
    );

    const applyRes = await request(app.getHttpServer())
      .post(`/v1/jobs/${jobId}/apply`)
      .set('Authorization', `Bearer ${applicantToken}`)
      .send({ attachedDocumentLabels: ['Passport', 'CDC', 'COC'] })
      .expect(201);
    const createdApp = bodyOf<{
      data: {
        id: string;
        applicantStatus: string;
        viewed: boolean;
        viewedAt: string | null;
        attachedDocumentLabels: string[];
      };
    }>(applyRes).data;
    const applicationId = createdApp.id;
    expect(createdApp.applicantStatus).toBe('SENT');
    expect(createdApp.viewed).toBe(false);
    expect(createdApp.viewedAt).toBeNull();
    expect(createdApp.attachedDocumentLabels).toEqual(['Passport', 'CDC', 'COC']);

    // Duplicate apply rejected with 409
    await request(app.getHttpServer())
      .post(`/v1/jobs/${jobId}/apply`)
      .set('Authorization', `Bearer ${applicantToken}`)
      .send({ attachedDocumentLabels: ['Passport'] })
      .expect(409);

    // 5. Recruiter opens application detail -> auto-transitions NEW -> VIEWED & records viewedAt
    const viewedDetail = await request(app.getHttpServer())
      .get(`/v1/recruiter/applications/${applicationId}`)
      .set('Authorization', `Bearer ${verifiedRecruiterToken}`)
      .expect(200);
    const viewedData = bodyOf<{
      data: { recruiterStage: string; applicantStatus: string; viewedAt: string | null };
    }>(viewedDetail).data;
    expect(viewedData.recruiterStage).toBe('VIEWED');
    expect(viewedData.applicantStatus).toBe('VIEWED');
    expect(viewedData.viewedAt).toBeTruthy();

    // Applicant tracker confirms viewed state is visible
    const trackerAfterView = await request(app.getHttpServer())
      .get('/v1/applicants/me/applications')
      .set('Authorization', `Bearer ${applicantToken}`)
      .expect(200);
    const viewedTracker = bodyOf<{
      data: Array<{ applicantStatus: string; viewed: boolean; viewedAt: string | null }>;
    }>(trackerAfterView).data;
    expect(viewedTracker[0]?.applicantStatus).toBe('VIEWED');
    expect(viewedTracker[0]?.viewed).toBe(true);
    expect(viewedTracker[0]?.viewedAt).toBeTruthy();

    // 6. Recruiter moves stage -> INTERVIEW with notes & tags -> applicant sees SHORTLISTED
    await request(app.getHttpServer())
      .patch(`/v1/recruiter/applications/${applicationId}/stage`)
      .set('Authorization', `Bearer ${verifiedRecruiterToken}`)
      .send({
        stage: 'INTERVIEW',
        notes: 'Strong tanker experience; schedule technical superintendent call.',
        tags: ['tanker', 'priority'],
        historyNote: 'Moved to technical interview',
      })
      .expect(200);

    const trackerAfterInterview = await request(app.getHttpServer())
      .get('/v1/applicants/me/applications')
      .set('Authorization', `Bearer ${applicantToken}`)
      .expect(200);
    const shortlistedTracker = bodyOf<{
      data: Array<{ applicantStatus: string; recruiterNotes?: unknown }>;
    }>(trackerAfterInterview).data;
    expect(shortlistedTracker[0]?.applicantStatus).toBe('SHORTLISTED');
    expect(shortlistedTracker[0]?.recruiterNotes).toBeUndefined();

    // Move OFFERED -> still SHORTLISTED -> then HIRED
    await request(app.getHttpServer())
      .patch(`/v1/recruiter/applications/${applicationId}/stage`)
      .set('Authorization', `Bearer ${verifiedRecruiterToken}`)
      .send({ stage: 'OFFERED' })
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/v1/recruiter/applications/${applicationId}/stage`)
      .set('Authorization', `Bearer ${verifiedRecruiterToken}`)
      .send({ stage: 'HIRED', historyNote: 'Signed sea-going contract' })
      .expect(200);

    const trackerFinal = await request(app.getHttpServer())
      .get('/v1/applicants/me/applications')
      .set('Authorization', `Bearer ${applicantToken}`)
      .expect(200);
    const finalTracker = bodyOf<{
      data: Array<{ applicantStatus: string; statusHistory: unknown[] }>;
    }>(trackerFinal).data;
    expect(finalTracker[0]?.applicantStatus).toBe('HIRED');
    expect(finalTracker[0]?.statusHistory.length).toBeGreaterThanOrEqual(5);

    // Phase 2 summary profile now includes Phase 5 whereTheyApplied
    const profileSummary = await request(app.getHttpServer())
      .get('/v1/applicants/me/summary')
      .set('Authorization', `Bearer ${applicantToken}`)
      .expect(200);
    const summaryData = bodyOf<{
      data: { whereTheyApplied: Array<{ status: string }> };
    }>(profileSummary).data;
    expect(summaryData.whereTheyApplied).toHaveLength(1);
    expect(summaryData.whereTheyApplied[0]?.status).toBe('HIRED');

    // 7. Cross-company and cross-applicant isolation checks
    await request(app.getHttpServer())
      .get(`/v1/recruiter/jobs/${jobId}/applications`)
      .set('Authorization', `Bearer ${otherRecruiterToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .patch(`/v1/recruiter/applications/${applicationId}/stage`)
      .set('Authorization', `Bearer ${otherRecruiterToken}`)
      .send({ stage: 'REJECTED' })
      .expect(403);

    await request(app.getHttpServer())
      .post(`/v1/applicants/me/applications/${applicationId}/withdraw`)
      .set('Authorization', `Bearer ${otherApplicantToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get('/v1/applicants/me/applications')
      .set('Authorization', `Bearer ${verifiedRecruiterToken}`)
      .expect(403);
  });
});
