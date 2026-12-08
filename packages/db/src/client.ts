import { neonConfig } from '@neondatabase/serverless';
import { PrismaNeon } from '@prisma/adapter-neon';
import ws from 'ws';
import { PrismaClient } from './generated/prisma/client';

// Configure WebSocket constructor for Neon serverless driver in Node.js runtimes.
neonConfig.webSocketConstructor = ws;

export interface CreateDbClientOptions {
  connectionString: string;
}

/**
 * Creates a PrismaClient backed by Neon's pooled serverless adapter.
 * Runtime callers must supply the pooled DATABASE_URL (host contains `-pooler`).
 */
export function createDbClient(options: CreateDbClientOptions): PrismaClient {
  if (!options.connectionString || !options.connectionString.trim()) {
    throw new Error('DATABASE_URL connection string is required to create PrismaClient.');
  }

  const adapter = new PrismaNeon({
    connectionString: options.connectionString,
  });

  return new PrismaClient({ adapter });
}

/**
 * Executes a lightweight read probe against PostgreSQL to verify connectivity.
 */
export async function checkDatabaseHealth(client: PrismaClient): Promise<boolean> {
  await client.$queryRaw`SELECT 1`;
  return true;
}

export { PrismaClient };
