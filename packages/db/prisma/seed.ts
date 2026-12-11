import 'dotenv/config';
import {
  DbEnvSchema,
  NodeEnv,
  PASSWORD_POLICY_MESSAGE,
  isPasswordCompliant,
  normalizeEmail,
  validateEnv,
} from '@maritime/validation';
import argon2 from 'argon2';
import { UserRole, UserStatus } from '../src/generated/prisma/client';
import { createDbClient } from '../src/client';
import { seedDemoUsers } from '../src/seed-demo';
import { seedLookups } from '../src/seed-lookups';
import { seedRbac } from '../src/seed-rbac';

async function main(): Promise<void> {
  const env = validateEnv(DbEnvSchema);
  const prisma = createDbClient({ connectionString: env.DATABASE_URL });

  try {
    await prisma.systemMetadata.upsert({
      where: { key: 'phase' },
      update: { value: '2-applicant-profile' },
      create: { key: 'phase', value: '2-applicant-profile' },
    });

    await prisma.systemMetadata.upsert({
      where: { key: 'platform_name' },
      update: { value: 'Maritime Recruitment Platform' },
      create: { key: 'platform_name', value: 'Maritime Recruitment Platform' },
    });

    await seedRbac(prisma);
    await seedLookups(prisma);

    if (env.SEED_SUPER_ADMIN_EMAIL && env.SEED_SUPER_ADMIN_PASSWORD) {
      if (!isPasswordCompliant(env.SEED_SUPER_ADMIN_PASSWORD)) {
        throw new Error(`SEED_SUPER_ADMIN_PASSWORD invalid: ${PASSWORD_POLICY_MESSAGE}`);
      }

      const email = normalizeEmail(env.SEED_SUPER_ADMIN_EMAIL);
      const passwordHash = await argon2.hash(env.SEED_SUPER_ADMIN_PASSWORD, {
        type: argon2.argon2id,
      });

      const existing = await prisma.user.findUnique({ where: { email } });
      if (!existing) {
        const superAdmin = await prisma.user.create({
          data: {
            role: UserRole.SUPER_ADMIN,
            email,
            emailVerifiedAt: new Date(),
            passwordHash,
            status: UserStatus.ACTIVE,
          },
        });

        await prisma.auditLog.create({
          data: {
            actorUserId: superAdmin.id,
            actorRole: UserRole.SUPER_ADMIN,
            action: 'ADMIN_SUPER_ADMIN_SEEDED',
            resource: 'users',
            targetId: superAdmin.id,
            afterData: { email, role: UserRole.SUPER_ADMIN },
          },
        });

        console.info(`Seeded initial SUPER_ADMIN account (${email}).`);
      } else {
        console.info(`Initial SUPER_ADMIN account (${email}) already exists.`);
      }
    } else {
      console.info(
        'SEED_SUPER_ADMIN_EMAIL / SEED_SUPER_ADMIN_PASSWORD not set; skipped initial SUPER_ADMIN creation.',
      );
    }

    if (env.SEED_DEMO_USERS && (env.NODE_ENV !== NodeEnv.Production || env.ALLOW_DEMO_DEPLOYMENT)) {
      const demoResult = await seedDemoUsers(prisma);
      console.info(
        `Demo users seed result: created=[${demoResult.createdEmails.join(', ')}], existing=[${demoResult.existingEmails.join(', ')}].`,
      );
    } else if (env.SEED_DEMO_USERS && env.NODE_ENV === NodeEnv.Production) {
      console.warn(
        'SEED_DEMO_USERS ignored because NODE_ENV=production without ALLOW_DEMO_DEPLOYMENT=true.',
      );
    }

    console.info('Seeded RBAC roles, permissions, and Phase 1 metadata.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error('Database seed failed:', error);
  process.exit(1);
});
