import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { PaginationQueryDto } from './common-dtos';

export const JOB_STATUS_VALUES = ['OPEN', 'PAUSED', 'CLOSED'] as const;
export type JobStatusValue = (typeof JOB_STATUS_VALUES)[number];

export const RECRUITER_APPLICATION_STAGE_VALUES = [
  'NEW',
  'VIEWED',
  'SHORTLISTED',
  'INTERVIEW',
  'OFFERED',
  'HIRED',
  'REJECTED',
] as const;
export type RecruiterApplicationStageValue = (typeof RECRUITER_APPLICATION_STAGE_VALUES)[number];

export const APPLICANT_APPLICATION_STATUS_VALUES = [
  'SENT',
  'VIEWED',
  'SHORTLISTED',
  'HIRED',
  'REJECTED',
  'WITHDRAWN',
] as const;
export type ApplicantApplicationStatusValue = (typeof APPLICANT_APPLICATION_STATUS_VALUES)[number];

/**
 * Deterministic mapping between internal 7-stage recruiter pipeline and
 * 5 core applicant-visible tracker statuses (ADR 0004).
 */
export const RECRUITER_STAGE_TO_APPLICANT_STATUS: Record<
  RecruiterApplicationStageValue,
  Exclude<ApplicantApplicationStatusValue, 'WITHDRAWN'>
> = {
  NEW: 'SENT',
  VIEWED: 'VIEWED',
  SHORTLISTED: 'SHORTLISTED',
  INTERVIEW: 'SHORTLISTED',
  OFFERED: 'SHORTLISTED',
  HIRED: 'HIRED',
  REJECTED: 'REJECTED',
};

export function mapRecruiterStageToApplicantStatus(
  stage: RecruiterApplicationStageValue,
): Exclude<ApplicantApplicationStatusValue, 'WITHDRAWN'> {
  return RECRUITER_STAGE_TO_APPLICANT_STATUS[stage];
}

export function normalizeStringList(
  values: readonly string[] | undefined,
  maxItemLength = 80,
): string[] {
  if (!values || values.length === 0) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of values) {
    const trimmed = raw.trim().slice(0, maxItemLength);
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}

export class CreateJobDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(120)
  title!: string;

  @IsString()
  @IsNotEmpty()
  rankId!: string;

  @IsString()
  @IsNotEmpty()
  vesselTypeId!: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(120)
  location!: string;

  @Type(() => Number)
  @IsInt()
  @Min(100)
  @Max(1_000_000_000)
  salaryMinPaise!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(100)
  @Max(1_000_000_000)
  salaryMaxPaise?: number;

  @IsDateString()
  joinDate!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(36)
  durationMonths!: number;

  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  requiredDocuments!: string[];

  @IsOptional()
  @IsString()
  @MaxLength(3000)
  description?: string;
}

export class UpdateJobDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(120)
  title?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  rankId?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  vesselTypeId?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(120)
  location?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(100)
  @Max(1_000_000_000)
  salaryMinPaise?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(100)
  @Max(1_000_000_000)
  salaryMaxPaise?: number | null;

  @IsOptional()
  @IsDateString()
  joinDate?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(36)
  durationMonths?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  requiredDocuments?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(3000)
  description?: string | null;
}

export class ChangeJobStatusDto {
  @IsIn(JOB_STATUS_VALUES)
  status!: JobStatusValue;
}

export class JobSearchQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  departmentId?: string;

  @IsOptional()
  @IsString()
  rankId?: string;

  @IsOptional()
  @IsString()
  vesselTypeId?: string;

  @IsOptional()
  @IsString()
  vesselTypeIds?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(100)
  minSalaryPaise?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(100)
  maxSalaryPaise?: number;

  @IsOptional()
  @IsDateString()
  joinFrom?: string;

  @IsOptional()
  @IsDateString()
  joinTo?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(36)
  maxDurationMonths?: number;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  location?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;
}

export class CreateApplicationDto {
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  attachedDocumentLabels!: string[];
}

export class UpdateApplicationStageDto {
  @IsIn(RECRUITER_APPLICATION_STAGE_VALUES)
  stage!: RecruiterApplicationStageValue;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(500)
  historyNote?: string;
}

export class RecruiterApplicationsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(RECRUITER_APPLICATION_STAGE_VALUES)
  stage?: RecruiterApplicationStageValue;
}
