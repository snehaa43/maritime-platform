import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CompanyVerificationStatus, UserRole, UserStatus } from '@maritime/db';
import {
  AdminAuditLogQueryDto,
  AdminCompanyQueryDto,
  AdminUserQueryDto,
  COMPANY_VERIFICATION_STATUS_VALUES,
  USER_ROLE_FILTER_VALUES,
  USER_STATUS_FILTER_VALUES,
} from '@maritime/validation';
import { ResponseMetaDto } from '../../health/dto/health-response.dto';

export class PaginationMetaDto {
  @ApiProperty({ type: Number, example: 1 })
  page!: number;

  @ApiProperty({ type: Number, example: 20 })
  limit!: number;

  @ApiProperty({ type: Number, example: 42 })
  total!: number;

  @ApiProperty({ type: Number, example: 3 })
  totalPages!: number;
}

export class ApiAdminAuditLogQueryDto extends AdminAuditLogQueryDto {
  @ApiPropertyOptional({ type: Number, default: 1 })
  declare page: number;

  @ApiPropertyOptional({ type: Number, default: 20 })
  declare limit: number;

  @ApiPropertyOptional({ type: String })
  declare search?: string;

  @ApiPropertyOptional({ type: String })
  declare actorUserId?: string;

  @ApiPropertyOptional({ type: String })
  declare action?: string;

  @ApiPropertyOptional({ type: String })
  declare resource?: string;

  @ApiPropertyOptional({ type: String })
  declare targetId?: string;

  @ApiPropertyOptional({ type: String })
  declare from?: string;

  @ApiPropertyOptional({ type: String })
  declare to?: string;
}

export class ApiAdminUserQueryDto extends AdminUserQueryDto {
  @ApiPropertyOptional({ type: Number, default: 1 })
  declare page: number;

  @ApiPropertyOptional({ type: Number, default: 20 })
  declare limit: number;

  @ApiPropertyOptional({ type: String })
  declare search?: string;

  @ApiPropertyOptional({ enum: USER_ROLE_FILTER_VALUES })
  declare role?: (typeof USER_ROLE_FILTER_VALUES)[number];

  @ApiPropertyOptional({ enum: USER_STATUS_FILTER_VALUES })
  declare status?: (typeof USER_STATUS_FILTER_VALUES)[number];
}

export class ApiAdminCompanyQueryDto extends AdminCompanyQueryDto {
  @ApiPropertyOptional({ type: Number, default: 1 })
  declare page: number;

  @ApiPropertyOptional({ type: Number, default: 20 })
  declare limit: number;

  @ApiPropertyOptional({ type: String })
  declare search?: string;

  @ApiPropertyOptional({ enum: COMPANY_VERIFICATION_STATUS_VALUES })
  declare verificationStatus?: (typeof COMPANY_VERIFICATION_STATUS_VALUES)[number];
}

export class AdminAuditLogItemDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String, nullable: true })
  actorUserId!: string | null;

  @ApiProperty({ type: String, nullable: true })
  actorEmail!: string | null;

  @ApiProperty({ enum: UserRole, nullable: true })
  actorRole!: UserRole | null;

  @ApiProperty({ type: String })
  action!: string;

  @ApiProperty({ type: String })
  resource!: string;

  @ApiProperty({ type: String, nullable: true })
  targetId!: string | null;

  @ApiProperty({ type: Object, nullable: true })
  beforeData!: unknown;

  @ApiProperty({ type: Object, nullable: true })
  afterData!: unknown;

  @ApiProperty({ type: String, nullable: true })
  ipAddress!: string | null;

  @ApiProperty({ type: String, nullable: true })
  requestId!: string | null;

  @ApiProperty({ type: String })
  createdAt!: string;
}

export class AdminAuditLogListDataDto {
  @ApiProperty({ type: () => [AdminAuditLogItemDto] })
  items!: AdminAuditLogItemDto[];

  @ApiProperty({ type: () => PaginationMetaDto })
  pagination!: PaginationMetaDto;
}

export class AdminAuditLogListEnvelopeDto {
  @ApiProperty({ type: Boolean, example: true })
  success!: true;

  @ApiProperty({ type: () => AdminAuditLogListDataDto })
  data!: AdminAuditLogListDataDto;

  @ApiProperty({ type: () => ResponseMetaDto })
  meta!: ResponseMetaDto;
}

export class AdminUserListItemDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ enum: UserRole })
  role!: UserRole;

  @ApiProperty({ type: String, nullable: true })
  email!: string | null;

  @ApiProperty({ type: String, nullable: true })
  phone!: string | null;

  @ApiProperty({ enum: UserStatus })
  status!: UserStatus;

  @ApiProperty({ type: Boolean })
  totpEnabled!: boolean;

  @ApiProperty({ type: String, nullable: true })
  applicantName!: string | null;

  @ApiProperty({ type: String })
  createdAt!: string;
}

export class AdminUserListDataDto {
  @ApiProperty({ type: () => [AdminUserListItemDto] })
  items!: AdminUserListItemDto[];

  @ApiProperty({ type: () => PaginationMetaDto })
  pagination!: PaginationMetaDto;
}

export class AdminUserListEnvelopeDto {
  @ApiProperty({ type: Boolean, example: true })
  success!: true;

  @ApiProperty({ type: () => AdminUserListDataDto })
  data!: AdminUserListDataDto;

  @ApiProperty({ type: () => ResponseMetaDto })
  meta!: ResponseMetaDto;
}

export class AdminUserProfileSummaryDto {
  @ApiProperty({ type: String })
  profileId!: string;

  @ApiProperty({ type: String })
  fullName!: string;

  @ApiProperty({ type: Boolean })
  isStudent!: boolean;

  @ApiProperty({ type: String })
  nationality!: string;

  @ApiProperty({ type: String, nullable: true })
  departmentName!: string | null;

  @ApiProperty({ type: String, nullable: true })
  rankName!: string | null;

  @ApiProperty({ type: Number })
  seaServiceCount!: number;
}

export class AdminUserDetailDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ enum: UserRole })
  role!: UserRole;

  @ApiProperty({ type: String, nullable: true })
  email!: string | null;

  @ApiProperty({ type: String, nullable: true })
  phone!: string | null;

  @ApiProperty({ type: String, nullable: true })
  emailVerifiedAt!: string | null;

  @ApiProperty({ type: String, nullable: true })
  phoneVerifiedAt!: string | null;

  @ApiProperty({ enum: UserStatus })
  status!: UserStatus;

  @ApiProperty({ type: Boolean })
  totpEnabled!: boolean;

  @ApiProperty({ type: String, nullable: true })
  totpEnabledAt!: string | null;

  @ApiProperty({ type: Number })
  activeSessionCount!: number;

  @ApiProperty({ type: () => AdminUserProfileSummaryDto, nullable: true })
  applicantProfile!: AdminUserProfileSummaryDto | null;

  @ApiProperty({ type: String })
  createdAt!: string;
}

export class AdminUserDetailEnvelopeDto {
  @ApiProperty({ type: Boolean, example: true })
  success!: true;

  @ApiProperty({ type: () => AdminUserDetailDto })
  data!: AdminUserDetailDto;

  @ApiProperty({ type: () => ResponseMetaDto })
  meta!: ResponseMetaDto;
}

export class AdminCompanyItemDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  legalName!: string;

  @ApiProperty({ type: String })
  registrationNumber!: string;

  @ApiProperty({ type: String })
  website!: string;

  @ApiProperty({ type: String })
  businessEmail!: string;

  @ApiProperty({ enum: CompanyVerificationStatus })
  verificationStatus!: CompanyVerificationStatus;

  @ApiProperty({ type: Boolean })
  requiresExtraProof!: boolean;

  @ApiProperty({ type: String, nullable: true })
  verifiedAt!: string | null;

  @ApiProperty({ type: String, nullable: true })
  rejectionReason!: string | null;

  @ApiProperty({ type: String })
  createdAt!: string;
}

export class AdminCompanyListDataDto {
  @ApiProperty({ type: () => [AdminCompanyItemDto] })
  items!: AdminCompanyItemDto[];

  @ApiProperty({ type: () => PaginationMetaDto })
  pagination!: PaginationMetaDto;
}

export class AdminCompanyListEnvelopeDto {
  @ApiProperty({ type: Boolean, example: true })
  success!: true;

  @ApiProperty({ type: () => AdminCompanyListDataDto })
  data!: AdminCompanyListDataDto;

  @ApiProperty({ type: () => ResponseMetaDto })
  meta!: ResponseMetaDto;
}

export class AdminCompanyDetailEnvelopeDto {
  @ApiProperty({ type: Boolean, example: true })
  success!: true;

  @ApiProperty({ type: () => AdminCompanyItemDto })
  data!: AdminCompanyItemDto;

  @ApiProperty({ type: () => ResponseMetaDto })
  meta!: ResponseMetaDto;
}
