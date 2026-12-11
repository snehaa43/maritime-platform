import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  Max,
  Min,
  MinLength,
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
const REDIS_URL_PATTERN = /^rediss?:\/\/.+/i;
const HEX_64_PATTERN = /^[a-fA-F0-9]{64}$/;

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
  @Matches(REDIS_URL_PATTERN, {
    message: 'REDIS_URL must be a valid redis:// or rediss:// connection string',
  })
  REDIS_URL!: string;

  @TrimString()
  @IsString()
  @IsNotEmpty()
  CORS_ORIGINS = 'http://localhost:3000,http://localhost:3001';

  @TrimString()
  @IsUrl({ require_tld: false, require_protocol: true, protocols: ['http', 'https'] })
  @IsNotEmpty()
  APP_WEB_URL = 'http://localhost:3000';

  @TrimString()
  @IsUrl({ require_tld: false, require_protocol: true, protocols: ['http', 'https'] })
  @IsNotEmpty()
  APP_ADMIN_URL = 'http://localhost:3001';

  @ParseEnvBoolean()
  @IsBoolean()
  SWAGGER_ENABLED = true;

  @TrimString()
  @IsString()
  @MinLength(32)
  JWT_ACCESS_SECRET!: string;

  @TrimString()
  @IsString()
  @MinLength(32)
  JWT_REFRESH_SECRET!: string;

  @TrimString()
  @IsString()
  @MinLength(32)
  OTP_HMAC_SECRET!: string;

  @TrimString()
  @IsString()
  @Matches(HEX_64_PATTERN, {
    message: 'TOTP_ENCRYPTION_KEY must be a 64-character hex string (32 bytes)',
  })
  TOTP_ENCRYPTION_KEY!: string;

  @TrimString()
  @IsString()
  @MinLength(32)
  CSRF_SECRET!: string;

  @TrimString()
  @IsString()
  @IsNotEmpty()
  ADMIN_COOKIE_NAME = 'mp_admin_access';

  @TrimString()
  @IsString()
  @IsNotEmpty()
  ADMIN_REFRESH_COOKIE_NAME = 'mp_admin_refresh';

  @TrimString()
  @IsOptional()
  @IsString()
  ADMIN_COOKIE_DOMAIN?: string;

  @TrimString()
  @IsOptional()
  @IsString()
  ADMIN_ALLOWED_IPS?: string;

  @TrimString()
  @IsString()
  @IsNotEmpty()
  SMS_ALLOWED_COUNTRY_CODES = '91';

  @Type(() => Number)
  @IsInt()
  @Min(1)
  SMS_DAILY_GLOBAL_CAP = 500;

  @TrimString()
  @IsOptional()
  @IsString()
  RESEND_API_KEY?: string;

  @TrimString()
  @IsOptional()
  @IsString()
  EMAIL_FROM?: string;

  @TrimString()
  @IsOptional()
  @IsString()
  MESSAGE_CENTRAL_CUSTOMER_ID?: string;

  @TrimString()
  @IsOptional()
  @IsString()
  MESSAGE_CENTRAL_KEY?: string;

  @ParseEnvBoolean()
  @IsBoolean()
  DEV_AUTH_DUMMY_MODE = false;

  @ParseEnvBoolean()
  @IsBoolean()
  ALLOW_DEMO_DEPLOYMENT = false;

  @TrimString()
  @IsOptional()
  @Matches(/^\d{6}$/, {
    message: 'DEV_DUMMY_OTP_CODE must be a 6-digit numeric string',
  })
  DEV_DUMMY_OTP_CODE?: string;

  @TrimString()
  @IsString()
  @IsNotEmpty()
  STORAGE_DRIVER: 'local' | 's3' = 'local';

  @TrimString()
  @IsString()
  @IsNotEmpty()
  STORAGE_LOCAL_DIR = '.storage/private';

  @TrimString()
  @IsOptional()
  @MinLength(32)
  STORAGE_SIGNED_URL_SECRET?: string;

  @TrimString()
  @IsOptional()
  @IsString()
  STORAGE_S3_ENDPOINT?: string;

  @TrimString()
  @IsOptional()
  @IsString()
  STORAGE_S3_BUCKET?: string;

  @TrimString()
  @IsString()
  @IsNotEmpty()
  STORAGE_S3_REGION = 'auto';

  @TrimString()
  @IsOptional()
  @IsString()
  STORAGE_S3_ACCESS_KEY_ID?: string;

  @TrimString()
  @IsOptional()
  @IsString()
  STORAGE_S3_SECRET_ACCESS_KEY?: string;
}

/**
 * Startup environment schema for the Prisma DB CLI and seed tools.
 */
export class DbEnvSchema {
  @IsEnum(NodeEnv)
  NODE_ENV: NodeEnv = NodeEnv.Development;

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

  @ParseEnvBoolean()
  @IsBoolean()
  SEED_DEMO_USERS = false;

  @ParseEnvBoolean()
  @IsBoolean()
  ALLOW_DEMO_DEPLOYMENT = false;

  @TrimString()
  @IsOptional()
  @IsEmail()
  SEED_SUPER_ADMIN_EMAIL?: string;

  @IsOptional()
  @IsString()
  SEED_SUPER_ADMIN_PASSWORD?: string;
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

  @ParseEnvBoolean()
  @IsBoolean()
  NEXT_PUBLIC_DEMO_AUTH_ENABLED = false;
}
