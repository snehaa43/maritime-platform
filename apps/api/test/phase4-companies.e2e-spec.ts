import { randomBytes } from 'node:crypto';
import { type INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import {
  type CompanyMemberRole,
  CompanyVerificationStatus,
  ROLE_SEED_DEFINITIONS,
  UserRole,
  UserStatus,
} from '@maritime/db';
import request from 'supertest';
import { type App } from 'supertest/types';
import { AdminModule } from '../src/admin/admin.module';
import { configureAppPipeline } from '../src/app-bootstrap';
import { AuditModule } from '../src/audit/audit.module';
import { JwtAuthGuard } from '../src/auth/guards/jwt-auth.guard';
import { RbacGuard } from '../src/auth/guards/rbac.guard';
import { TokenService } from '../src/auth/tokens/token.service';
import { CompaniesModule } from '../src/companies/companies.module';
import { validateApiEnv } from '../src/config/env.config';
import { PrismaModule } from '../src/prisma/prisma.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { EMAIL_PROVIDER } from '../src/providers/email/email-provider.interface';
import { FakeEmailProvider } from '../src/providers/email/fake-email.provider';
import { ProvidersModule } from '../src/providers/providers.module';
import { FakeSmsProvider } from '../src/providers/sms/fake-sms.provider';
import { SMS_PROVIDER } from '../src/providers/sms/sms-provider.interface';
import { RedisModule } from '../src/redis/redis.module';
import { RedisService } from '../src/redis/redis.service';
import { FakeStorageProvider } from '../src/storage/fake-storage.provider';
import { STORAGE_PROVIDER } from '../src/storage/storage-provider.interface';
import { StorageModule } from '../src/storage/storage.module';

describe('Phase 4 Companies, Domain Proof, Invites, Storage & Verified Guard (e2e)', () => {
  let app: INestApplication<App>;
  let tokenService: TokenService;
  let fakeEmail: FakeEmailProvider;
  let fakeStorage: FakeStorageProvider;

  interface UserRow {
    id: string;
    role: UserRole;
    email: string;
    status: UserStatus;
    totpEnabledAt: Date | null;
    isAdminRole: boolean;
  }

  interface CompanyRow {
    id: string;
    legalName: string;
    registrationNumber: string;
    website: string;
    businessEmail: string;
    verificationStatus: CompanyVerificationStatus;
    requiresExtraProof: boolean;
    verifiedAt: Date | null;
    rejectionReason: string | null;
    createdAt: Date;
    updatedAt: Date;
  }

  interface MemberRow {
    id: string;
    companyId: string;
    userId: string;
    memberRole: CompanyMemberRole;
    createdAt: Date;
  }

  interface DocRow {
    id: string;
    companyId: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    storageKey: string;
    uploadedByUserId: string;
    createdAt: Date;
  }

  interface InviteRow {
    id: string;
    companyId: string;
    email: string;
    memberRole: CompanyMemberRole;
    tokenHash: string;
    invitedByUserId: string;
    expiresAt: Date;
    acceptedAt: Date | null;
    revokedAt: Date | null;
  }

  const users: UserRow[] = [
    {
      id: 'u_rec_1',
      role: UserRole.RECRUITER,
      email: 'crewing@pacific.example.com',
      status: UserStatus.ACTIVE,
      totpEnabledAt: null,
      isAdminRole: false,
    },
    {
      id: 'u_rec_2',
      role: UserRole.RECRUITER,
      email: 'mate@pacific.example.com',
      status: UserStatus.ACTIVE,
      totpEnabledAt: null,
      isAdminRole: false,
    },
    {
      id: 'u_rec_free',
      role: UserRole.RECRUITER,
      email: 'smallagency@gmail.com',
      status: UserStatus.ACTIVE,
      totpEnabledAt: null,
      isAdminRole: false,
    },
    {
      id: 'u_app',
      role: UserRole.APPLICANT,
      email: 'seafarer@example.com',
      status: UserStatus.ACTIVE,
      totpEnabledAt: null,
      isAdminRole: false,
    },
    {
      id: 'u_officer',
      role: UserRole.VERIFICATION_OFFICER,
      email: 'officer@maritime.test',
      status: UserStatus.ACTIVE,
      totpEnabledAt: new Date(),
      isAdminRole: true,
    },
    {
      id: 'u_support',
      role: UserRole.SUPPORT_AGENT,
      email: 'support@maritime.test',
      status: UserStatus.ACTIVE,
      totpEnabledAt: new Date(),
      isAdminRole: true,
    },
  ];

  const companies: CompanyRow[] = [];
  const members: MemberRow[] = [];
  const docs: DocRow[] = [];
  const invites: InviteRow[] = [];
  const auditLogs: Array<Record<string, unknown>> = [];

  const mockDb = {
    session: {
      findUnique: jest.fn(({ where }: { where: { id: string } }) => {
        const userId = where.id.replace(/^adm_|^pub_/, '');
        const u = users.find((x) => x.id === userId);
        if (!u) return Promise.resolve(null);
        return Promise.resolve({
          id: where.id,
          userId: u.id,
          isAdminSession: where.id.startsWith('adm_'),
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
      }),
      update: jest.fn(() => Promise.resolve({})),
    },
    role: {
      findUnique: jest.fn(({ where }: { where: { name: UserRole } }) => {
        const def = ROLE_SEED_DEFINITIONS.find((r) => r.name === where.name);
        return Promise.resolve({
          name: where.name,
          permissions: (def?.permissions ?? []).map(([action, resource]) => ({
            permission: { action, resource },
          })),
        });
      }),
    },
    auditLog: {
      create: jest.fn(({ data }: { data: Record<string, unknown> }) => {
        auditLogs.push(data);
        return Promise.resolve({ id: `log_${auditLogs.length}`, ...data });
      }),
    },
    user: {
      findUnique: jest.fn(({ where }: { where: { id?: string; email?: string } }) => {
        const u = where.id
          ? users.find((x) => x.id === where.id)
          : users.find((x) => x.email === where.email);
        if (!u) return Promise.resolve(null);
        return Promise.resolve({
          ...u,
          roleRef: { isAdminRole: u.isAdminRole },
          companyMembership: members.find((m) => m.userId === u.id) ?? null,
        });
      }),
    },
    company: {
      findUnique: jest.fn(({ where }: { where: { id?: string; registrationNumber?: string } }) => {
        const c = where.id
          ? companies.find((x) => x.id === where.id)
          : companies.find((x) => x.registrationNumber === where.registrationNumber);
        return Promise.resolve(c ?? null);
      }),
      findMany: jest.fn(
        ({ where }: { where: { verificationStatus?: CompanyVerificationStatus } }) => {
          const filtered = where.verificationStatus
            ? companies.filter((c) => c.verificationStatus === where.verificationStatus)
            : companies;
          return Promise.resolve(
            filtered.map((c) => ({
              ...c,
              documents: docs.filter((d) => d.companyId === c.id),
            })),
          );
        },
      ),
      update: jest.fn(({ where, data }: { where: { id: string }; data: Partial<CompanyRow> }) => {
        const c = companies.find((x) => x.id === where.id)!;
        Object.assign(c, data, { updatedAt: new Date() });
        return Promise.resolve(c);
      }),
    },
    companyMember: {
      findUnique: jest.fn(({ where }: { where: { userId: string } }) => {
        const m = members.find((x) => x.userId === where.userId);
        if (!m) return Promise.resolve(null);
        const c = companies.find((x) => x.id === m.companyId)!;
        const u = users.find((x) => x.id === m.userId)!;
        return Promise.resolve({
          ...m,
          user: { email: u.email },
          company: {
            ...c,
            documents: docs.filter((d) => d.companyId === c.id),
            members: members
              .filter((x) => x.companyId === c.id)
              .map((x) => ({
                ...x,
                user: { email: users.find((ux) => ux.id === x.userId)?.email ?? null },
              })),
            invites: invites.filter(
              (inv) => inv.companyId === c.id && !inv.acceptedAt && !inv.revokedAt,
            ),
          },
        });
      }),
    },
    companyRegistrationDoc: {
      create: jest.fn(({ data }: { data: Omit<DocRow, 'id' | 'createdAt'> }) => {
        const row: DocRow = { ...data, id: `doc_${docs.length + 1}`, createdAt: new Date() };
        docs.push(row);
        return Promise.resolve(row);
      }),
    },
    recruiterInvite: {
      create: jest.fn(({ data }: { data: Omit<InviteRow, 'id' | 'acceptedAt' | 'revokedAt'> }) => {
        const row: InviteRow = {
          ...data,
          id: `inv_${invites.length + 1}`,
          acceptedAt: null,
          revokedAt: null,
        };
        invites.push(row);
        return Promise.resolve(row);
      }),
      findUnique: jest.fn(({ where }: { where: { tokenHash: string } }) =>
        Promise.resolve(invites.find((x) => x.tokenHash === where.tokenHash) ?? null),
      ),
    },
    $transaction: jest.fn(async (cb: (tx: unknown) => Promise<unknown>) => {
      const tx = {
        company: {
          create: ({ data }: { data: Partial<CompanyRow> }) => {
            const row: CompanyRow = {
              id: `comp_${companies.length + 1}`,
              legalName: data.legalName!,
              registrationNumber: data.registrationNumber!,
              website: data.website!,
              businessEmail: data.businessEmail!,
              verificationStatus: CompanyVerificationStatus.PENDING,
              requiresExtraProof: Boolean(data.requiresExtraProof),
              verifiedAt: null,
              rejectionReason: null,
              createdAt: new Date(),
              updatedAt: new Date(),
            };
            companies.push(row);
            return Promise.resolve(row);
          },
        },
        companyMember: {
          create: ({ data }: { data: Omit<MemberRow, 'id' | 'createdAt'> }) => {
            const row: MemberRow = {
              ...data,
              id: `mem_${members.length + 1}`,
              createdAt: new Date(),
            };
            members.push(row);
            return Promise.resolve(row);
          },
        },
        user: {
          update: ({ where, data }: { where: { id: string }; data: { role: UserRole } }) => {
            const u = users.find((x) => x.id === where.id)!;
            u.role = data.role;
            return Promise.resolve(u);
          },
        },
        recruiterInvite: {
          update: ({ where, data }: { where: { id: string }; data: { acceptedAt: Date } }) => {
            const inv = invites.find((x) => x.id === where.id)!;
            inv.acceptedAt = data.acceptedAt;
            return Promise.resolve(inv);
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

    fakeEmail = new FakeEmailProvider();
    fakeStorage = new FakeStorageProvider();

    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, validate: validateApiEnv }),
        PrismaModule,
        RedisModule,
        AuditModule,
        ProvidersModule,
        StorageModule,
        CompaniesModule,
        AdminModule,
      ],
      providers: [
        TokenService,
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: APP_GUARD, useClass: RbacGuard },
      ],
    })
      .overrideProvider(PrismaService)
      .useValue({ db: mockDb })
      .overrideProvider(RedisService)
      .useValue({
        get: jest.fn(),
        setWithTtl: jest.fn(),
        delete: jest.fn(),
      })
      .overrideProvider(EMAIL_PROVIDER)
      .useValue(fakeEmail)
      .overrideProvider(SMS_PROVIDER)
      .useValue(new FakeSmsProvider())
      .overrideProvider(STORAGE_PROVIDER)
      .useValue(fakeStorage)
      .compile();

    app = moduleRef.createNestApplication();
    configureAppPipeline(app);
    await app.init();

    tokenService = moduleRef.get(TokenService);
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  function bearer(userId: string, role: UserRole, aud: 'public' | 'admin' = 'public'): string {
    return tokenService.signAccessToken({
      sub: userId,
      sid: `${aud === 'admin' ? 'adm' : 'pub'}_${userId}`,
      role,
      aud,
    });
  }

  it('enforces domain match vs free-email proof flagging, blocks unverified companies, and verifies admin approval + invites', async () => {
    const rec1Token = bearer('u_rec_1', UserRole.RECRUITER);
    const rec2Token = bearer('u_rec_2', UserRole.RECRUITER);
    const recFreeToken = bearer('u_rec_free', UserRole.RECRUITER);
    const appToken = bearer('u_app', UserRole.APPLICANT);
    const officerToken = bearer('u_officer', UserRole.VERIFICATION_OFFICER, 'admin');
    const supportToken = bearer('u_support', UserRole.SUPPORT_AGENT, 'admin');

    // Non-free domain mismatch rejected with 400
    await request(app.getHttpServer())
      .post('/v1/companies')
      .set('Authorization', `Bearer ${rec1Token}`)
      .send({
        legalName: 'Pacific Shipping Pvt Ltd',
        registrationNumber: 'CIN-1001',
        website: 'https://pacific.example.com',
        businessEmail: 'crewing@othercorp.com',
      })
      .expect(400);

    // Applicant cannot create company -> 403
    await request(app.getHttpServer())
      .post('/v1/companies')
      .set('Authorization', `Bearer ${appToken}`)
      .send({
        legalName: 'Applicant Fake Co',
        registrationNumber: 'CIN-9999',
        website: 'https://fake.example.com',
        businessEmail: 'a@fake.example.com',
      })
      .expect(403);

    // Corporate domain creates PENDING company & promotes creator -> COMPANY_ADMIN
    const createRes = await request(app.getHttpServer())
      .post('/v1/companies')
      .set('Authorization', `Bearer ${rec1Token}`)
      .send({
        legalName: 'Pacific Shipping Pvt Ltd',
        registrationNumber: 'CIN-1001',
        website: 'https://pacific.example.com',
        businessEmail: 'crewing@pacific.example.com',
      })
      .expect(201);

    const company1 = (
      createRes.body as {
        data: { company: { id: string; verificationStatus: string; requiresExtraProof: boolean } };
      }
    ).data.company;
    expect(company1.verificationStatus).toBe('PENDING');
    expect(company1.requiresExtraProof).toBe(false);

    // Free email provider allowed but flagged requiresExtraProof=true and still PENDING
    const freeRes = await request(app.getHttpServer())
      .post('/v1/companies')
      .set('Authorization', `Bearer ${recFreeToken}`)
      .send({
        legalName: 'Coastal Agency',
        registrationNumber: 'CIN-2002',
        website: 'https://coastalagency.example.com',
        businessEmail: 'coastalagency@gmail.com',
      })
      .expect(201);
    expect(
      (freeRes.body as { data: { company: { requiresExtraProof: boolean } } }).data.company
        .requiresExtraProof,
    ).toBe(true);

    // Unverified company blocked by VerifiedCompanyGuard -> 403 COMPANY_NOT_VERIFIED
    await request(app.getHttpServer())
      .get('/v1/companies/me/verified-status')
      .set('Authorization', `Bearer ${bearer('u_rec_1', UserRole.COMPANY_ADMIN)}`)
      .expect(403);

    // Reject spoofed PDF magic bytes -> 400
    await request(app.getHttpServer())
      .post('/v1/companies/me/documents')
      .set('Authorization', `Bearer ${bearer('u_rec_1', UserRole.COMPANY_ADMIN)}`)
      .send({
        fileName: 'cert.pdf',
        mimeType: 'application/pdf',
        contentBase64: Buffer.from('not-a-pdf').toString('base64'),
      })
      .expect(400);

    // Upload valid PDF registration doc -> 201 + signed URL
    const uploadRes = await request(app.getHttpServer())
      .post('/v1/companies/me/documents')
      .set('Authorization', `Bearer ${bearer('u_rec_1', UserRole.COMPANY_ADMIN)}`)
      .send({
        fileName: 'incorporation.pdf',
        mimeType: 'application/pdf',
        contentBase64: Buffer.from('%PDF-1.4\nIncorporation Certificate').toString('base64'),
      })
      .expect(201);
    expect((uploadRes.body as { data: { signedUrl: string } }).data.signedUrl).toContain(
      'fake-storage.example.test',
    );
    expect(fakeStorage.objects.size).toBe(1);

    // Support agent cannot access admin verification queue or approve -> 403
    await request(app.getHttpServer())
      .get('/v1/admin/verification/companies')
      .set('Authorization', `Bearer ${supportToken}`)
      .expect(403);

    // Verification officer views queue & rejects/approves with mandatory reason
    const queueRes = await request(app.getHttpServer())
      .get('/v1/admin/verification/companies?status=PENDING')
      .set('Authorization', `Bearer ${officerToken}`)
      .expect(200);
    expect((queueRes.body as { data: { items: unknown[] } }).data.items).toHaveLength(2);

    await request(app.getHttpServer())
      .post(`/v1/admin/verification/companies/${company1.id}/decision`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ decision: 'APPROVE', reason: 'ROC incorporation document verified.' })
      .expect(200);

    // Verified company passes VerifiedCompanyGuard -> 200
    const verifiedRes = await request(app.getHttpServer())
      .get('/v1/companies/me/verified-status')
      .set('Authorization', `Bearer ${bearer('u_rec_1', UserRole.COMPANY_ADMIN)}`)
      .expect(200);
    expect((verifiedRes.body as { data: { verified: boolean } }).data.verified).toBe(true);

    // Invite applicant fails -> 403; invite recruiter succeeds via Resend/IEmailProvider
    await request(app.getHttpServer())
      .post('/v1/companies/me/invites')
      .set('Authorization', `Bearer ${bearer('u_rec_1', UserRole.COMPANY_ADMIN)}`)
      .send({ email: 'seafarer@example.com', memberRole: 'RECRUITER' })
      .expect(403);

    await request(app.getHttpServer())
      .post('/v1/companies/me/invites')
      .set('Authorization', `Bearer ${bearer('u_rec_1', UserRole.COMPANY_ADMIN)}`)
      .send({ email: 'mate@pacific.example.com', memberRole: 'RECRUITER' })
      .expect(201);

    const lastSent = fakeEmail.sentEmails[fakeEmail.sentEmails.length - 1]!;
    const tokenMatch = lastSent.text.match(/inviteToken=([a-f0-9]+)/);
    expect(tokenMatch?.[1]).toBeTruthy();

    await request(app.getHttpServer())
      .post('/v1/companies/invites/accept')
      .set('Authorization', `Bearer ${rec2Token}`)
      .send({ token: tokenMatch![1] })
      .expect(200);

    expect(auditLogs.some((log) => log['action'] === 'ADMIN_COMPANY_VERIFIED')).toBe(true);
  });
});
