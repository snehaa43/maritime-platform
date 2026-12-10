import { IsDateString, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from './common-dtos';
import { EmptyToUndefined } from './profile-dtos';

export const USER_ROLE_FILTER_VALUES = [
  'APPLICANT',
  'RECRUITER',
  'COMPANY_ADMIN',
  'SUPER_ADMIN',
  'VERIFICATION_OFFICER',
  'SUPPORT_AGENT',
  'FINANCE',
] as const;

export const USER_STATUS_FILTER_VALUES = ['ACTIVE', 'SUSPENDED'] as const;

export const COMPANY_VERIFICATION_STATUS_VALUES = ['PENDING', 'VERIFIED', 'REJECTED'] as const;

export class AdminAuditLogQueryDto extends PaginationQueryDto {
  @EmptyToUndefined()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @EmptyToUndefined()
  @IsOptional()
  @IsString()
  @MaxLength(64)
  actorUserId?: string;

  @EmptyToUndefined()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  action?: string;

  @EmptyToUndefined()
  @IsOptional()
  @IsString()
  @MaxLength(64)
  resource?: string;

  @EmptyToUndefined()
  @IsOptional()
  @IsString()
  @MaxLength(64)
  targetId?: string;

  @EmptyToUndefined()
  @IsOptional()
  @IsDateString()
  from?: string;

  @EmptyToUndefined()
  @IsOptional()
  @IsDateString()
  to?: string;
}

export class AdminUserQueryDto extends PaginationQueryDto {
  @EmptyToUndefined()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @EmptyToUndefined()
  @IsOptional()
  @IsIn(USER_ROLE_FILTER_VALUES)
  role?: (typeof USER_ROLE_FILTER_VALUES)[number];

  @EmptyToUndefined()
  @IsOptional()
  @IsIn(USER_STATUS_FILTER_VALUES)
  status?: (typeof USER_STATUS_FILTER_VALUES)[number];
}

export class AdminCompanyQueryDto extends PaginationQueryDto {
  @EmptyToUndefined()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @EmptyToUndefined()
  @IsOptional()
  @IsIn(COMPANY_VERIFICATION_STATUS_VALUES)
  verificationStatus?: (typeof COMPANY_VERIFICATION_STATUS_VALUES)[number];
}
