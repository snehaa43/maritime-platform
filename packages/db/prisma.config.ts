import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    // Prisma CLI migrations MUST use the direct (unpooled) Neon connection string.
    // Fallback to empty string allows offline `prisma generate` without DB credentials.
    url: process.env.DATABASE_URL_UNPOOLED ?? '',
  },
});
