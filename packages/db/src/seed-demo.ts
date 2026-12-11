import { CURRENT_LEGAL_CONSENT_VERSION } from '@maritime/validation';
import { ConsentType, type PrismaClient, UserRole, UserStatus } from './generated/prisma/client';

export interface DemoAuthAccountDefinition {
  key: 'marine_demo';
  label: string;
  role: UserRole;
  email: string;
  phone: string | null;
}

/**
 * Non-production dummy account for testing Phase 1 OTP sign-in.
 * Never seeded when NODE_ENV=production unless ALLOW_DEMO_DEPLOYMENT=true.
 */
export const DEMO_AUTH_ACCOUNTS: readonly DemoAuthAccountDefinition[] = [
  {
    key: 'marine_demo',
    label: 'Demo Seafarer (Email OTP only)',
    role: UserRole.APPLICANT,
    email: 'marine@example.com',
    phone: null,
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

    await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          role: account.role,
          email: account.email,
          emailVerifiedAt: now,
          phone: account.phone,
          phoneVerifiedAt: account.phone ? now : null,
          passwordHash: null,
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
            hasPassword: false,
          },
        },
      });
    });

    createdEmails.push(account.email);
  }

  return { createdEmails, existingEmails };
}
