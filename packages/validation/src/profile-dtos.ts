import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { TrimString } from './env-schemas';

const E164_PHONE_PATTERN = /^\+[1-9]\d{6,14}$/;

export function EmptyToUndefined(): PropertyDecorator {
  return Transform(({ value }: { value: unknown }) => {
    if (typeof value === 'string') {
      const trimmed = value.trim();
      return trimmed.length === 0 ? undefined : trimmed;
    }
    return value;
  });
}

export class UpsertApplicantProfileDto {
  @IsBoolean()
  isStudent = false;

  @TrimString()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  fullName!: string;

  @EmptyToUndefined()
  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @TrimString()
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  nationality!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(12)
  @Transform(({ value }: { value: unknown }): unknown =>
    Array.isArray(value)
      ? (value as unknown[])
          .map((item): unknown => (typeof item === 'string' ? item.trim() : item))
          .filter((item) => typeof item !== 'string' || item.length > 0)
      : value,
  )
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  @MaxLength(40, { each: true })
  languages!: string[];

  @EmptyToUndefined()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  city?: string;

  @EmptyToUndefined()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  stateOrRegion?: string;

  @EmptyToUndefined()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  country?: string;

  @EmptyToUndefined()
  @IsOptional()
  @IsEmail()
  contactEmail?: string;

  @EmptyToUndefined()
  @IsOptional()
  @Matches(E164_PHONE_PATTERN, {
    message: 'contactPhone must be a valid E.164 phone number (e.g. +919876543210)',
  })
  contactPhone?: string;

  @EmptyToUndefined()
  @IsOptional()
  @IsString()
  @MaxLength(280)
  headline?: string;

  @ValidateIf((o: UpsertApplicantProfileDto) => !o.isStudent)
  @EmptyToUndefined()
  @IsString()
  @IsNotEmpty()
  departmentId?: string;

  @ValidateIf((o: UpsertApplicantProfileDto) => !o.isStudent)
  @EmptyToUndefined()
  @IsString()
  @IsNotEmpty()
  rankId?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  vesselTypeIds?: string[];

  @EmptyToUndefined()
  @IsOptional()
  @IsDateString()
  availabilityDate?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(1_000_000_000)
  expectedSalaryPaise?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(60)
  yearsOfExperience?: number;

  @ValidateIf((o: UpsertApplicantProfileDto) => o.isStudent === true)
  @EmptyToUndefined()
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  instituteName?: string;

  @ValidateIf((o: UpsertApplicantProfileDto) => o.isStudent === true)
  @EmptyToUndefined()
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  courseName?: string;

  @ValidateIf((o: UpsertApplicantProfileDto) => o.isStudent === true)
  @EmptyToUndefined()
  @IsDateString()
  expectedGraduationDate?: string;
}

export class CreateSeaServiceDto {
  @TrimString()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  vesselName!: string;

  @TrimString()
  @IsString()
  @IsNotEmpty()
  vesselTypeId!: string;

  @TrimString()
  @IsString()
  @IsNotEmpty()
  rankId!: string;

  @TrimString()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  companyName!: string;

  @IsDateString()
  fromDate!: string;

  @EmptyToUndefined()
  @IsOptional()
  @IsDateString()
  toDate?: string;
}

export class UpdateSeaServiceDto {
  @EmptyToUndefined()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  vesselName?: string;

  @EmptyToUndefined()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  vesselTypeId?: string;

  @EmptyToUndefined()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  rankId?: string;

  @EmptyToUndefined()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  companyName?: string;

  @EmptyToUndefined()
  @IsOptional()
  @IsDateString()
  fromDate?: string;

  @EmptyToUndefined()
  @IsOptional()
  @IsDateString()
  toDate?: string | null;
}

export function formatInrFromPaise(paise: number): string {
  const rupees = Math.round(paise / 100);
  return `INR ${rupees.toLocaleString('en-IN')}`;
}
