import { CURRENT_LEGAL_CONSENT_VERSION } from '@maritime/validation';
import argon2 from 'argon2';
import { ConsentType, type PrismaClient, UserRole, UserStatus } from './generated/prisma/client';

export interface DemoAuthAccountDefinition {
  key: 'seafarer_password' | 'seafarer_otp_only' | 'recruiter_password';
  label: string;
  role: UserRole;
  email: string;
  phone: string | null;
  password: string | null;
}

/**
 * Non-production dummy accounts for testing Phase 1 sign-in, OTP verification,
 * identifier linking, and session management locally.
 * Never seeded or valid when NODE_ENV=production.
 */
export const DEMO_AUTH_ACCOUNTS: readonly DemoAuthAccountDefinition[] = [
  {
    key: 'seafarer_password',
    label: 'Demo Seafarer (Email, Phone & Password)',
    role: UserRole.APPLICANT,
    email: 'seafarer.demo@example.com',
    phone: '+919876543210',
    password: 'Seafarer@123',
  },
  {
    key: 'seafarer_otp_only',
    label: 'Demo Seafarer (Email OTP only)',
    role: UserRole.APPLICANT,
    email: 'seafarer.otp@example.com',
    phone: null,
    password: null,
  },
  {
    key: 'recruiter_password',
    label: 'Demo Recruiter (Email, Phone & Password)',
    role: UserRole.RECRUITER,
    email: 'recruiter.demo@example.com',
    phone: '+919876543211',
    password: 'Recruiter@123',
  },
] as const;

export async function seedDemoUsers(prisma: PrismaClient): Promise<{
  createdEmails: string[];
  existingEmails: string[];
}> {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_DEPLOYMENT !== 'true') {
    throw new Error('Refusing to seed dummy accounts when NODE_ENV=production.');
  }

  const createdEmails: string[] = [];
  const existingEmails: string[] = [];
  const now = new Date();

  for (const account of DEMO_AUTH_ACCOUNTS) {
    const existingByEmail = await prisma.user.findUnique({
      where: { email: account.email },
      select: { id: true },
    });

    if (existingByEmail) {
      existingEmails.push(account.email);
      continue;
    }

    if (account.phone) {
      const existingByPhone = await prisma.user.findUnique({
        where: { phone: account.phone },
        select: { id: true },
      });
      if (existingByPhone) {
        existingEmails.push(account.email);
        continue;
      }
    }

    const passwordHash = account.password
      ? await argon2.hash(account.password, { type: argon2.argon2id })
      : null;

    await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          role: account.role,
          email: account.email,
          emailVerifiedAt: now,
          phone: account.phone,
          phoneVerifiedAt: account.phone ? now : null,
          passwordHash,
          status: UserStatus.ACTIVE,
        },
      });

      await tx.consentRecord.createMany({
        data: [
          {
            userId: created.id,
            consentType: ConsentType.TERMS_AND_PRIVACY,
            version: CURRENT_LEGAL_CONSENT_VERSION,
          },
          {
            userId: created.id,
            consentType: ConsentType.RECRUITER_CONTACT_VISIBILITY,
            version: CURRENT_LEGAL_CONSENT_VERSION,
          },
        ],
      });

      await tx.auditLog.create({
        data: {
          actorUserId: created.id,
          actorRole: account.role,
          action: 'DEMO_USER_SEEDED',
          resource: 'users',
          targetId: created.id,
          afterData: {
            email: account.email,
            phone: account.phone,
            role: account.role,
            hasPassword: Boolean(account.password),
          },
        },
      });
    });

    createdEmails.push(account.email);
  }

  return { createdEmails, existingEmails };
}
