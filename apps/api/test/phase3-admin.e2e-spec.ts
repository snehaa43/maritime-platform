import { randomBytes } from 'node:crypto';
import { type INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import {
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
import { PUBLIC_ACCESS_COOKIE_NAME, TokenService } from '../src/auth/tokens/token.service';
import { validateApiEnv } from '../src/config/env.config';
import { PrismaModule } from '../src/prisma/prisma.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Phase 3 Admin Portal, MFA Enforcement, Policy RBAC & Audit Logs (e2e)', () => {
  let app: INestApplication<App>;
  let tokenService: TokenService;

  const users = [
    {
      id: 'u_super',
      role: UserRole.SUPER_ADMIN,
      email: 'super@maritime.test',
      phone: null,
      emailVerifiedAt: new Date(),
      phoneVerifiedAt: null,
      status: UserStatus.ACTIVE,
      totpEnabledAt: new Date(),
      createdAt: new Date(),
      isAdminRole: true,
    },
    {
      id: 'u_super_no_mfa',
      role: UserRole.SUPER_ADMIN,
      email: 'super.nomfa@maritime.test',
      phone: null,
      emailVerifiedAt: new Date(),
      phoneVerifiedAt: null,
      status: UserStatus.ACTIVE,
      totpEnabledAt: null,
      createdAt: new Date(),
      isAdminRole: true,
    },
    {
      id: 'u_officer',
      role: UserRole.VERIFICATION_OFFICER,
      email: 'officer@maritime.test',
      phone: null,
      emailVerifiedAt: new Date(),
      phoneVerifiedAt: null,
      status: UserStatus.ACTIVE,
      totpEnabledAt: new Date(),
      createdAt: new Date(),
      isAdminRole: true,
    },
    {
      id: 'u_support',
      role: UserRole.SUPPORT_AGENT,
      email: 'support@maritime.test',
      phone: null,
      emailVerifiedAt: new Date(),
      phoneVerifiedAt: null,
      status: UserStatus.ACTIVE,
      totpEnabledAt: new Date(),
      createdAt: new Date(),
      isAdminRole: true,
    },
    {
      id: 'u_finance',
      role: UserRole.FINANCE,
      email: 'finance@maritime.test',
      phone: null,
      emailVerifiedAt: new Date(),
      phoneVerifiedAt: null,
      status: UserStatus.ACTIVE,
      totpEnabledAt: new Date(),
      createdAt: new Date(),
      isAdminRole: true,
    },
    {
      id: 'u_applicant',
      role: UserRole.APPLICANT,
      email: 'seafarer.demo@example.com',
      phone: '+919876543210',
      emailVerifiedAt: new Date(),
      phoneVerifiedAt: new Date(),
      status: UserStatus.ACTIVE,
      totpEnabledAt: null,
      createdAt: new Date(),
      isAdminRole: false,
    },
  ];

  const companies = [
    {
      id: 'comp_1',
      legalName: 'Pacific Shipping Lines Pvt Ltd',
      registrationNumber: 'CIN-U61100MH2020PTC123456',
      website: 'https://pacificshipping.example.com',
      businessEmail: 'crewing@pacificshipping.example.com',
      verificationStatus: CompanyVerificationStatus.VERIFIED,
      requiresExtraProof: false,
      verifiedAt: new Date(),
      rejectionReason: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  const auditLogs: Array<{
    id: string;
    actorUserId: string | null;
    actorRole: UserRole | null;
    action: string;
    resource: string;
    targetId: string | null;
    beforeData: unknown;
    afterData: unknown;
    ipAddress: string | null;
    requestId: string | null;
    createdAt: Date;
  }> = [];

  const mockDb = {
    session: {
      findUnique: jest.fn(({ where }: { where: { id: string } }) => {
        const isPublicCookieSession = where.id.startsWith('pub_');
        const userId = where.id.replace(/^adm_|^pub_/, '');
        const user = users.find((u) => u.id === userId);
        if (!user) return Promise.resolve(null);
        return Promise.resolve({
          id: where.id,
          userId: user.id,
          isAdminSession: !isPublicCookieSession && user.isAdminRole,
          revokedAt: null,
          expiresAt: new Date(Date.now() + 3600_000),
          lastActivityAt: new Date(),
          user: {
            id: user.id,
            role: user.role,
            status: user.status,
            totpEnabledAt: user.totpEnabledAt,
            roleRef: { name: user.role, isAdminRole: user.isAdminRole },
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
        const row = {
          id: `log_${auditLogs.length + 1}`,
          actorUserId: (data['actorUserId'] as string | null) ?? null,
          actorRole: (data['actorRole'] as UserRole | null) ?? null,
          action: data['action'] as string,
          resource: data['resource'] as string,
          targetId: (data['targetId'] as string | null) ?? null,
          beforeData: data['beforeData'] ?? null,
          afterData: data['afterData'] ?? null,
          ipAddress: (data['ipAddress'] as string | null) ?? null,
          requestId: (data['requestId'] as string | null) ?? null,
          createdAt: new Date(),
        };
        auditLogs.unshift(row);
        return Promise.resolve(row);
      }),
      count: jest.fn(() => Promise.resolve(auditLogs.length)),
      findMany: jest.fn(() =>
        Promise.resolve(
          auditLogs.map((row) => ({
            ...row,
            actor: {
              email: users.find((u) => u.id === row.actorUserId)?.email ?? null,
            },
          })),
        ),
      ),
    },
    user: {
      count: jest.fn(() => Promise.resolve(users.length)),
      findMany: jest.fn(() =>
        Promise.resolve(
          users.map((u) => ({
            ...u,
            applicantProfile: u.id === 'u_applicant' ? { fullName: 'Demo Seafarer' } : null,
          })),
        ),
      ),
      findUnique: jest.fn(({ where }: { where: { id: string } }) => {
        const u = users.find((item) => item.id === where.id);
        if (!u) return Promise.resolve(null);
        return Promise.resolve({
          ...u,
          applicantProfile:
            u.id === 'u_applicant'
              ? {
                  id: 'prof_1',
                  fullName: 'Demo Seafarer',
                  isStudent: false,
                  nationality: 'Indian',
                  department: { name: 'Deck Department' },
                  rank: { name: 'Master / Captain' },
                  _count: { seaServices: 2 },
                }
              : null,
          _count: { sessions: 1 },
        });
      }),
    },
    company: {
      count: jest.fn(() => Promise.resolve(companies.length)),
      findMany: jest.fn(() => Promise.resolve(companies)),
      findUnique: jest.fn(({ where }: { where: { id: string } }) =>
        Promise.resolve(companies.find((c) => c.id === where.id) ?? null),
      ),
    },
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
        AuditModule,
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
      .compile();

    app = moduleRef.createNestApplication();
    configureAppPipeline(app);
    await app.init();

    tokenService = moduleRef.get(TokenService);
  });

  afterAll(async () => {
    await app.close();
  });

  function adminBearer(userId: string, role: UserRole): string {
    return tokenService.signAccessToken({
      sub: userId,
      sid: `adm_${userId}`,
      role,
      aud: 'admin',
    });
  }

  function publicBearer(userId: string, role: UserRole): string {
    return tokenService.signAccessToken({
      sub: userId,
      sid: `pub_${userId}`,
      role,
      aud: 'public',
    });
  }

  it('blocks unauthenticated requests, public cookies, non-admin roles, and admins without MFA', async () => {
    await request(app.getHttpServer()).get('/v1/admin/users').expect(401);

    // Public JWT presented on admin route -> 401 audience mismatch
    await request(app.getHttpServer())
      .get('/v1/admin/users')
      .set('Authorization', `Bearer ${publicBearer('u_applicant', UserRole.APPLICANT)}`)
      .expect(401);

    // Public cookie presented on admin route -> 401 (admin route only reads admin cookie)
    await request(app.getHttpServer())
      .get('/v1/admin/users')
      .set(
        'Cookie',
        `${PUBLIC_ACCESS_COOKIE_NAME}=${publicBearer('u_super', UserRole.SUPER_ADMIN)}`,
      )
      .expect(401);

    // Admin without active TOTP MFA -> 403 ADMIN_MFA_REQUIRED
    await request(app.getHttpServer())
      .get('/v1/admin/users')
      .set('Authorization', `Bearer ${adminBearer('u_super_no_mfa', UserRole.SUPER_ADMIN)}`)
      .expect(403);
  });

  it('enforces policy-based RBAC per admin role and logs every admin read to immutable audit logs', async () => {
    auditLogs.length = 0;

    // FINANCE can view companies, but is denied users and audit logs
    await request(app.getHttpServer())
      .get('/v1/admin/companies')
      .set('Authorization', `Bearer ${adminBearer('u_finance', UserRole.FINANCE)}`)
      .expect(200);

    await request(app.getHttpServer())
      .get('/v1/admin/users')
      .set('Authorization', `Bearer ${adminBearer('u_finance', UserRole.FINANCE)}`)
      .expect(403);

    await request(app.getHttpServer())
      .get('/v1/admin/audit-logs')
      .set('Authorization', `Bearer ${adminBearer('u_finance', UserRole.FINANCE)}`)
      .expect(403);

    // VERIFICATION_OFFICER can inspect users and companies, but not audit logs
    await request(app.getHttpServer())
      .get('/v1/admin/users/u_applicant')
      .set('Authorization', `Bearer ${adminBearer('u_officer', UserRole.VERIFICATION_OFFICER)}`)
      .expect(200);

    await request(app.getHttpServer())
      .get('/v1/admin/audit-logs')
      .set('Authorization', `Bearer ${adminBearer('u_officer', UserRole.VERIFICATION_OFFICER)}`)
      .expect(403);

    // SUPPORT_AGENT & SUPER_ADMIN can view audit logs
    const auditRes = await request(app.getHttpServer())
      .get('/v1/admin/audit-logs?page=1&limit=20')
      .set('Authorization', `Bearer ${adminBearer('u_support', UserRole.SUPPORT_AGENT)}`)
      .expect(200);

    const actionsLogged = (
      auditRes.body as { data: { items: Array<{ action: string }> } }
    ).data.items.map((item) => item.action);
    expect(actionsLogged).toEqual(
      expect.arrayContaining([
        'ADMIN_COMPANY_LIST_VIEWED',
        'ADMIN_USER_DETAIL_VIEWED',
        'ADMIN_AUDIT_LOG_VIEWED',
      ]),
    );

    // Immutable audit log: edit & delete routes must not exist (404)
    await request(app.getHttpServer())
      .patch('/v1/admin/audit-logs/log_1')
      .set('Authorization', `Bearer ${adminBearer('u_super', UserRole.SUPER_ADMIN)}`)
      .send({ action: 'TAMPER' })
      .expect(404);

    await request(app.getHttpServer())
      .delete('/v1/admin/audit-logs/log_1')
      .set('Authorization', `Bearer ${adminBearer('u_super', UserRole.SUPER_ADMIN)}`)
      .expect(404);
  });
});
