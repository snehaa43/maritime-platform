import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  APPLICANT_APPLICATION_STATUS_VALUES,
  CreateApplicationDto,
  RECRUITER_APPLICATION_STAGE_VALUES,
  RecruiterApplicationsQueryDto,
  UpdateApplicationStageDto,
} from '@maritime/validation';
import { ResponseMetaDto } from '../../health/dto/health-response.dto';

export class ApiCreateApplicationDto extends CreateApplicationDto {
  @ApiProperty({ type: [String], example: ['Passport', 'CDC', 'COC'] })
  declare attachedDocumentLabels: string[];
}

export class ApiUpdateApplicationStageDto extends UpdateApplicationStageDto {
  @ApiProperty({ enum: RECRUITER_APPLICATION_STAGE_VALUES, example: 'INTERVIEW' })
  declare stage: (typeof RECRUITER_APPLICATION_STAGE_VALUES)[number];

  @ApiPropertyOptional({ type: String, nullable: true })
  declare notes?: string | null;

  @ApiPropertyOptional({ type: [String] })
  declare tags?: string[];

  @ApiPropertyOptional({ type: String })
  declare historyNote?: string;
}

export class ApiRecruiterApplicationsQueryDto extends RecruiterApplicationsQueryDto {
  @ApiPropertyOptional({ type: Number, default: 1 })
  declare page: number;

  @ApiPropertyOptional({ type: Number, default: 20 })
  declare limit: number;

  @ApiPropertyOptional({ enum: RECRUITER_APPLICATION_STAGE_VALUES })
  declare stage?: (typeof RECRUITER_APPLICATION_STAGE_VALUES)[number];
}

export class ApplicationHistoryItemDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ enum: RECRUITER_APPLICATION_STAGE_VALUES })
  recruiterStage!: (typeof RECRUITER_APPLICATION_STAGE_VALUES)[number];

  @ApiProperty({ enum: APPLICANT_APPLICATION_STATUS_VALUES })
  applicantStatus!: (typeof APPLICANT_APPLICATION_STATUS_VALUES)[number];

  @ApiProperty({ type: String, nullable: true })
  note!: string | null;

  @ApiProperty({ type: String })
  createdAt!: string;
}

export class ApplicantApplicationItemDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  jobId!: string;

  @ApiProperty({ type: String })
  jobTitle!: string;

  @ApiProperty({ type: String })
  companyName!: string;

  @ApiProperty({ type: String })
  rankName!: string;

  @ApiProperty({ type: String })
  vesselTypeName!: string;

  @ApiProperty({ type: String })
  location!: string;

  @ApiProperty({ type: Number })
  salaryMinPaise!: number;

  @ApiProperty({ type: Number, nullable: true })
  salaryMaxPaise!: number | null;

  @ApiProperty({ type: String })
  joinDate!: string;

  @ApiProperty({ type: Number })
  durationMonths!: number;

  @ApiProperty({ enum: APPLICANT_APPLICATION_STATUS_VALUES })
  applicantStatus!: (typeof APPLICANT_APPLICATION_STATUS_VALUES)[number];

  @ApiProperty({ type: Boolean })
  viewed!: boolean;

  @ApiProperty({ type: String, nullable: true })
  viewedAt!: string | null;

  @ApiProperty({ type: String, nullable: true })
  withdrawnAt!: string | null;

  @ApiProperty({ type: [String] })
  attachedDocumentLabels!: string[];

  @ApiProperty({ type: [ApplicationHistoryItemDto] })
  statusHistory!: ApplicationHistoryItemDto[];

  @ApiProperty({ type: String })
  createdAt!: string;

  @ApiProperty({ type: String })
  updatedAt!: string;
}

export class ApplicantApplicationListEnvelopeDto {
  @ApiProperty({ type: [ApplicantApplicationItemDto] })
  data!: ApplicantApplicationItemDto[];

  @ApiProperty({ type: ResponseMetaDto })
  meta!: ResponseMetaDto;
}

export class ApplicantApplicationDetailEnvelopeDto {
  @ApiProperty({ type: ApplicantApplicationItemDto })
  data!: ApplicantApplicationItemDto;

  @ApiProperty({ type: ResponseMetaDto })
  meta!: ResponseMetaDto;
}

export class RecruiterApplicationSeaServiceSummaryDto {
  @ApiProperty({ type: String })
  vesselName!: string;

  @ApiProperty({ type: String })
  vesselTypeName!: string;

  @ApiProperty({ type: String })
  rankName!: string;

  @ApiProperty({ type: String })
  companyName!: string;

  @ApiProperty({ type: String })
  fromDate!: string;

  @ApiProperty({ type: String, nullable: true })
  toDate!: string | null;
}

export class RecruiterApplicantSummaryDto {
  @ApiProperty({ type: String })
  userId!: string;

  @ApiProperty({ type: String })
  fullName!: string;

  @ApiProperty({ type: Boolean })
  isStudent!: boolean;

  @ApiProperty({ type: String, nullable: true })
  headline!: string | null;

  @ApiProperty({ type: String, nullable: true })
  rankName!: string | null;

  @ApiProperty({ type: String, nullable: true })
  nationality!: string | null;

  @ApiProperty({ type: Number, nullable: true })
  expectedSalaryPaise!: number | null;

  @ApiProperty({ type: String, nullable: true })
  availabilityDate!: string | null;

  @ApiProperty({ type: Number, nullable: true })
  yearsOfExperience!: number | null;

  @ApiProperty({ type: String, nullable: true })
  contactEmail!: string | null;

  @ApiProperty({ type: String, nullable: true })
  contactPhone!: string | null;
}

export class RecruiterApplicationItemDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  jobId!: string;

  @ApiProperty({ type: String })
  jobTitle!: string;

  @ApiProperty({ enum: RECRUITER_APPLICATION_STAGE_VALUES })
  recruiterStage!: (typeof RECRUITER_APPLICATION_STAGE_VALUES)[number];

  @ApiProperty({ enum: APPLICANT_APPLICATION_STATUS_VALUES })
  applicantStatus!: (typeof APPLICANT_APPLICATION_STATUS_VALUES)[number];

  @ApiProperty({ type: [String] })
  attachedDocumentLabels!: string[];

  @ApiProperty({ type: String, nullable: true })
  recruiterNotes!: string | null;

  @ApiProperty({ type: [String] })
  tags!: string[];

  @ApiProperty({ type: String, nullable: true })
  viewedAt!: string | null;

  @ApiProperty({ type: String, nullable: true })
  withdrawnAt!: string | null;

  @ApiProperty({ type: RecruiterApplicantSummaryDto })
  applicant!: RecruiterApplicantSummaryDto;

  @ApiProperty({ type: [RecruiterApplicationSeaServiceSummaryDto] })
  seaServices!: RecruiterApplicationSeaServiceSummaryDto[];

  @ApiProperty({ type: [ApplicationHistoryItemDto] })
  statusHistory!: ApplicationHistoryItemDto[];

  @ApiProperty({ type: String })
  createdAt!: string;

  @ApiProperty({ type: String })
  updatedAt!: string;
}

export class ApplicationsPaginationDto {
  @ApiProperty({ type: Number })
  page!: number;

  @ApiProperty({ type: Number })
  limit!: number;

  @ApiProperty({ type: Number })
  total!: number;

  @ApiProperty({ type: Number })
  totalPages!: number;
}

export class RecruiterApplicationListDataDto {
  @ApiProperty({ type: [RecruiterApplicationItemDto] })
  items!: RecruiterApplicationItemDto[];

  @ApiProperty({ type: ApplicationsPaginationDto })
  pagination!: ApplicationsPaginationDto;
}

export class RecruiterApplicationListEnvelopeDto {
  @ApiProperty({ type: RecruiterApplicationListDataDto })
  data!: RecruiterApplicationListDataDto;

  @ApiProperty({ type: ResponseMetaDto })
  meta!: ResponseMetaDto;
}

export class RecruiterApplicationDetailEnvelopeDto {
  @ApiProperty({ type: RecruiterApplicationItemDto })
  data!: RecruiterApplicationItemDto;

  @ApiProperty({ type: ResponseMetaDto })
  meta!: ResponseMetaDto;
}
