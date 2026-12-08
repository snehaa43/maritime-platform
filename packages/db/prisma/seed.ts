import 'dotenv/config';
import { DbEnvSchema, validateEnv } from '@maritime/validation';
import { createDbClient } from '../src/client';

async function main(): Promise<void> {
  const env = validateEnv(DbEnvSchema);
  const prisma = createDbClient({ connectionString: env.DATABASE_URL });

  try {
    await prisma.systemMetadata.upsert({
      where: { key: 'phase' },
      update: { value: '0-foundation' },
      create: { key: 'phase', value: '0-foundation' },
    });

    await prisma.systemMetadata.upsert({
      where: { key: 'platform_name' },
      update: { value: 'Maritime Recruitment Platform' },
      create: { key: 'platform_name', value: 'Maritime Recruitment Platform' },
    });

    console.info('Seeded Phase 0 system_metadata records.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error('Database seed failed:', error);
  process.exit(1);
});
