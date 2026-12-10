import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ChangeJobStatusDto,
  CreateJobDto,
  JOB_STATUS_VALUES,
  JobSearchQueryDto,
  UpdateJobDto,
} from '@maritime/validation';
import { ResponseMetaDto } from '../../health/dto/health-response.dto';

export class ApiCreateJobDto extends CreateJobDto {
  @ApiProperty({ type: String, example: 'Chief Officer - MR Oil Tanker' })
  declare title: string;

  @ApiProperty({ type: String })
  declare rankId: string;

  @ApiProperty({ type: String })
  declare vesselTypeId: string;

  @ApiProperty({ type: String, example: 'Mumbai, India' })
  declare location: string;

  @ApiProperty({ type: Number, example: 55000000, description: 'Monthly INR minimum in paise' })
  declare salaryMinPaise: number;

  @ApiPropertyOptional({
    type: Number,
    example: 65000000,
    description: 'Monthly INR maximum in paise',
  })
  declare salaryMaxPaise?: number;

  @ApiProperty({ type: String, example: '2026-07-15' })
  declare joinDate: string;

  @ApiProperty({ type: Number, example: 6 })
  declare durationMonths: number;

  @ApiProperty({ type: [String], example: ['Passport', 'CDC', 'COC', 'STCW COP'] })
  declare requiredDocuments: string[];

  @ApiPropertyOptional({ type: String })
  declare description?: string;
}

export class ApiUpdateJobDto extends UpdateJobDto {
  @ApiPropertyOptional({ type: String })
  declare title?: string;

  @ApiPropertyOptional({ type: String })
  declare rankId?: string;

  @ApiPropertyOptional({ type: String })
  declare vesselTypeId?: string;

  @ApiPropertyOptional({ type: String })
  declare location?: string;

  @ApiPropertyOptional({ type: Number })
  declare salaryMinPaise?: number;

  @ApiPropertyOptional({ type: Number, nullable: true })
  declare salaryMaxPaise?: number | null;

  @ApiPropertyOptional({ type: String })
  declare joinDate?: string;

  @ApiPropertyOptional({ type: Number })
  declare durationMonths?: number;

  @ApiPropertyOptional({ type: [String] })
  declare requiredDocuments?: string[];

  @ApiPropertyOptional({ type: String, nullable: true })
  declare description?: string | null;
}

export class ApiChangeJobStatusDto extends ChangeJobStatusDto {
  @ApiProperty({ enum: JOB_STATUS_VALUES, example: 'PAUSED' })
  declare status: (typeof JOB_STATUS_VALUES)[number];
}

export class ApiJobSearchQueryDto extends JobSearchQueryDto {
  @ApiPropertyOptional({ type: Number, default: 1 })
  declare page: number;

  @ApiPropertyOptional({ type: Number, default: 20 })
  declare limit: number;

  @ApiPropertyOptional({ type: String })
  declare departmentId?: string;

  @ApiPropertyOptional({ type: String })
  declare rankId?: string;

  @ApiPropertyOptional({ type: String })
  declare vesselTypeId?: string;

  @ApiPropertyOptional({
    type: String,
    description: 'Comma-separated vessel type IDs for multi-vessel matching',
  })
  declare vesselTypeIds?: string;

  @ApiPropertyOptional({ type: Number })
  declare minSalaryPaise?: number;

  @ApiPropertyOptional({ type: Number })
  declare maxSalaryPaise?: number;

  @ApiPropertyOptional({ type: String })
  declare joinFrom?: string;

  @ApiPropertyOptional({ type: String })
  declare joinTo?: string;

  @ApiPropertyOptional({ type: Number })
  declare maxDurationMonths?: number;

  @ApiPropertyOptional({ type: String })
  declare location?: string;

  @ApiPropertyOptional({ type: String })
  declare search?: string;
}

export class JobItemDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  companyId!: string;

  @ApiProperty({ type: String })
  companyName!: string;

  @ApiProperty({ type: String })
  title!: string;

  @ApiProperty({ type: String })
  rankId!: string;

  @ApiProperty({ type: String })
  rankName!: string;

  @ApiProperty({ type: String })
  departmentName!: string;

  @ApiProperty({ type: String })
  vesselTypeId!: string;

  @ApiProperty({ type: String })
  vesselTypeName!: string;

  @ApiProperty({ type: String })
  location!: string;

  @ApiProperty({ type: Number })
  salaryMinPaise!: number;

  @ApiProperty({ type: Number, nullable: true })
  salaryMaxPaise!: number | null;

  @ApiProperty({ type: String, example: 'INR' })
  salaryCurrency!: string;

  @ApiProperty({ type: String, example: 'MONTHLY' })
  salaryPeriod!: string;

  @ApiProperty({ type: String, example: '2026-07-15' })
  joinDate!: string;

  @ApiProperty({ type: Number })
  durationMonths!: number;

  @ApiProperty({ type: [String] })
  requiredDocuments!: string[];

  @ApiProperty({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty({ enum: JOB_STATUS_VALUES })
  status!: (typeof JOB_STATUS_VALUES)[number];

  @ApiProperty({ type: Number })
  applicationsCount!: number;

  @ApiProperty({ type: String })
  createdAt!: string;

  @ApiProperty({ type: String })
  updatedAt!: string;
}

export class JobsPaginationDto {
  @ApiProperty({ type: Number })
  page!: number;

  @ApiProperty({ type: Number })
  limit!: number;

  @ApiProperty({ type: Number })
  total!: number;

  @ApiProperty({ type: Number })
  totalPages!: number;
}

export class JobListDataDto {
  @ApiProperty({ type: [JobItemDto] })
  items!: JobItemDto[];

  @ApiProperty({ type: JobsPaginationDto })
  pagination!: JobsPaginationDto;
}

export class JobListEnvelopeDto {
  @ApiProperty({ type: JobListDataDto })
  data!: JobListDataDto;

  @ApiProperty({ type: ResponseMetaDto })
  meta!: ResponseMetaDto;
}

export class JobDetailEnvelopeDto {
  @ApiProperty({ type: JobItemDto })
  data!: JobItemDto;

  @ApiProperty({ type: ResponseMetaDto })
  meta!: ResponseMetaDto;
}
