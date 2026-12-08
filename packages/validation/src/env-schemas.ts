import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  Max,
  Min,
} from 'class-validator';

export enum NodeEnv {
  Development = 'development',
  Test = 'test',
  Production = 'production',
}

/**
 * Trims string values during class-transformer hydration.
 */
export function TrimString(): PropertyDecorator {
  return Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  );
}

/**
 * Parses string booleans ('true', 'false', '1', '0') from environment variables.
 */
export function ParseEnvBoolean(): PropertyDecorator {
  return Transform(({ value }: { value: unknown }) => {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'string') {
      const normalized = value.trim().toLowerCase();
      if (normalized === 'true' || normalized === '1') return true;
      if (normalized === 'false' || normalized === '0') return false;
    }
    return value;
  });
}

const POSTGRES_URL_PATTERN = /^postgres(?:ql)?:\/\/.+/i;

/**
 * Startup environment schema for the NestJS API.
 */
export class ApiEnvSchema {
  @IsEnum(NodeEnv)
  NODE_ENV: NodeEnv = NodeEnv.Development;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT = 4000;

  @TrimString()
  @IsString()
  @IsNotEmpty()
  @Matches(POSTGRES_URL_PATTERN, {
    message: 'DATABASE_URL must be a valid PostgreSQL connection string',
  })
  DATABASE_URL!: string;

  @TrimString()
  @IsOptional()
  @IsString()
  @Matches(POSTGRES_URL_PATTERN, {
    message: 'DATABASE_URL_UNPOOLED must be a valid PostgreSQL connection string',
  })
  DATABASE_URL_UNPOOLED?: string;

  @TrimString()
  @IsString()
  @IsNotEmpty()
  CORS_ORIGINS = 'http://localhost:3000,http://localhost:3001';

  @ParseEnvBoolean()
  @IsBoolean()
  SWAGGER_ENABLED = true;
}

/**
 * Startup environment schema for the Prisma DB CLI and seed tools.
 */
export class DbEnvSchema {
  @TrimString()
  @IsString()
  @IsNotEmpty()
  @Matches(POSTGRES_URL_PATTERN, {
    message: 'DATABASE_URL must be a valid PostgreSQL connection string',
  })
  DATABASE_URL!: string;

  @TrimString()
  @IsString()
  @IsNotEmpty()
  @Matches(POSTGRES_URL_PATTERN, {
    message: 'DATABASE_URL_UNPOOLED must be a valid direct PostgreSQL connection string',
  })
  DATABASE_URL_UNPOOLED!: string;
}

/**
 * Public client-safe environment schema for Next.js frontend apps (web and admin).
 * Intentionally excludes all database credentials and private secrets.
 */
export class FrontendPublicEnvSchema {
  @TrimString()
  @IsUrl({ require_tld: false, require_protocol: true, protocols: ['http', 'https'] })
  @IsNotEmpty()
  NEXT_PUBLIC_API_URL = 'http://localhost:4000';

  @TrimString()
  @IsString()
  @IsNotEmpty()
  NEXT_PUBLIC_APP_NAME = 'Maritime Platform';
}
