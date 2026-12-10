import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  CreateSeaServiceDto,
  UpdateSeaServiceDto,
  UpsertApplicantProfileDto,
} from '@maritime/validation';
import { ResponseMetaDto } from '../../health/dto/health-response.dto';

export class ApiUpsertApplicantProfileDto extends UpsertApplicantProfileDto {
  @ApiProperty({ type: Boolean, example: false })
  declare isStudent: boolean;

  @ApiProperty({ type: String, example: 'Capt. Vikram Rao' })
  declare fullName: string;

  @ApiPropertyOptional({ type: String, example: '1988-05-14' })
  declare dateOfBirth?: string;

  @ApiProperty({ type: String, example: 'Indian' })
  declare nationality: string;

  @ApiProperty({ type: [String], example: ['English', 'Hindi'] })
  declare languages: string[];

  @ApiPropertyOptional({ type: String, example: 'Mumbai' })
  declare city?: string;

  @ApiPropertyOptional({ type: String, example: 'Maharashtra' })
  declare stateOrRegion?: string;

  @ApiPropertyOptional({ type: String, example: 'India' })
  declare country?: string;

  @ApiPropertyOptional({ type: String, example: 'seafarer.demo@example.com' })
  declare contactEmail?: string;

  @ApiPropertyOptional({ type: String, example: '+919876543210' })
  declare contactPhone?: string;

  @ApiPropertyOptional({ type: String, example: 'Master Mariner experienced on LNG tankers' })
  declare headline?: string;

  @ApiPropertyOptional({ type: String })
  declare departmentId?: string;

  @ApiPropertyOptional({ type: String })
  declare rankId?: string;

  @ApiPropertyOptional({ type: [String] })
  declare vesselTypeIds?: string[];

  @ApiPropertyOptional({ type: String, example: '2026-12-20' })
  declare availabilityDate?: string;

  @ApiPropertyOptional({ type: Number, example: 45000000 })
  declare expectedSalaryPaise?: number;

  @ApiPropertyOptional({ type: Number, example: 12 })
  declare yearsOfExperience?: number;

  @ApiPropertyOptional({ type: String, example: 'Tolani Maritime Institute' })
  declare instituteName?: string;

  @ApiPropertyOptional({ type: String, example: 'B.Tech Marine Engineering' })
  declare courseName?: string;

  @ApiPropertyOptional({ type: String, example: '2027-06-15' })
  declare expectedGraduationDate?: string;
}

export class ApiCreateSeaServiceDto extends CreateSeaServiceDto {
  @ApiProperty({ type: String, example: 'MV Pacific Horizon' })
  declare vesselName: string;

  @ApiProperty({ type: String })
  declare vesselTypeId: string;

  @ApiProperty({ type: String })
  declare rankId: string;

  @ApiProperty({ type: String, example: 'Oceanic Shipping Pvt Ltd' })
  declare companyName: string;

  @ApiProperty({ type: String, example: '2024-01-10' })
  declare fromDate: string;

  @ApiPropertyOptional({ type: String, example: '2024-10-15' })
  declare toDate?: string;
}

export class ApiUpdateSeaServiceDto extends UpdateSeaServiceDto {
  @ApiPropertyOptional({ type: String })
  declare vesselName?: string;

  @ApiPropertyOptional({ type: String })
  declare vesselTypeId?: string;

  @ApiPropertyOptional({ type: String })
  declare rankId?: string;

  @ApiPropertyOptional({ type: String })
  declare companyName?: string;

  @ApiPropertyOptional({ type: String })
  declare fromDate?: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  declare toDate?: string | null;
}

export class SeaServiceItemDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  vesselName!: string;

  @ApiProperty({ type: String })
  vesselTypeId!: string;

  @ApiProperty({ type: String })
  vesselTypeName!: string;

  @ApiProperty({ type: String })
  rankId!: string;

  @ApiProperty({ type: String })
  rankName!: string;

  @ApiProperty({ type: String })
  companyName!: string;

  @ApiProperty({ type: String, example: '2024-01-10' })
  fromDate!: string;

  @ApiProperty({ type: String, nullable: true, example: '2024-10-15' })
  toDate!: string | null;
}

export class ApplicantVesselTypeDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  code!: string;

  @ApiProperty({ type: String })
  name!: string;

  @ApiProperty({ type: String })
  category!: string;
}

export class ApplicantProfileDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  userId!: string;

  @ApiProperty({ type: Boolean })
  isStudent!: boolean;

  @ApiProperty({ type: String })
  fullName!: string;

  @ApiProperty({ type: String, nullable: true })
  dateOfBirth!: string | null;

  @ApiProperty({ type: String })
  nationality!: string;

  @ApiProperty({ type: [String] })
  languages!: string[];

  @ApiProperty({ type: String, nullable: true })
  city!: string | null;

  @ApiProperty({ type: String, nullable: true })
  stateOrRegion!: string | null;

  @ApiProperty({ type: String, nullable: true })
  country!: string | null;

  @ApiProperty({ type: String, nullable: true })
  contactEmail!: string | null;

  @ApiProperty({ type: String, nullable: true })
  contactPhone!: string | null;

  @ApiProperty({ type: String, nullable: true })
  headline!: string | null;

  @ApiProperty({ type: String, nullable: true })
  departmentId!: string | null;

  @ApiProperty({ type: String, nullable: true })
  departmentName!: string | null;

  @ApiProperty({ type: String, nullable: true })
  rankId!: string | null;

  @ApiProperty({ type: String, nullable: true })
  rankName!: string | null;

  @ApiProperty({ type: () => [ApplicantVesselTypeDto] })
  vesselTypes!: ApplicantVesselTypeDto[];

  @ApiProperty({ type: String, nullable: true })
  availabilityDate!: string | null;

  @ApiProperty({ type: Number, nullable: true })
  expectedSalaryPaise!: number | null;

  @ApiProperty({ type: String, example: 'INR' })
  expectedSalaryCurrency!: string;

  @ApiProperty({ type: String, example: 'MONTHLY' })
  expectedSalaryPeriod!: string;

  @ApiProperty({ type: Number, nullable: true })
  yearsOfExperience!: number | null;

  @ApiProperty({ type: String, nullable: true })
  instituteName!: string | null;

  @ApiProperty({ type: String, nullable: true })
  courseName!: string | null;

  @ApiProperty({ type: String, nullable: true })
  expectedGraduationDate!: string | null;

  @ApiProperty({ type: () => [SeaServiceItemDto] })
  seaServices!: SeaServiceItemDto[];
}

export class AccountContactDto {
  @ApiProperty({ type: String, nullable: true })
  email!: string | null;

  @ApiProperty({ type: String, nullable: true })
  phone!: string | null;
}

export class ApplicantProfileResponseDataDto {
  @ApiProperty({ type: () => ApplicantProfileDto, nullable: true })
  profile!: ApplicantProfileDto | null;

  @ApiProperty({ type: () => AccountContactDto })
  accountContact!: AccountContactDto;
}

export class ApplicantProfileEnvelopeDto {
  @ApiProperty({ type: Boolean, example: true })
  success!: true;

  @ApiProperty({ type: () => ApplicantProfileResponseDataDto })
  data!: ApplicantProfileResponseDataDto;

  @ApiProperty({ type: () => ResponseMetaDto })
  meta!: ResponseMetaDto;
}

export class SeaServiceListEnvelopeDto {
  @ApiProperty({ type: Boolean, example: true })
  success!: true;

  @ApiProperty({ type: () => [SeaServiceItemDto] })
  data!: SeaServiceItemDto[];

  @ApiProperty({ type: () => ResponseMetaDto })
  meta!: ResponseMetaDto;
}

export class SeaServiceSingleEnvelopeDto {
  @ApiProperty({ type: Boolean, example: true })
  success!: true;

  @ApiProperty({ type: () => SeaServiceItemDto })
  data!: SeaServiceItemDto;

  @ApiProperty({ type: () => ResponseMetaDto })
  meta!: ResponseMetaDto;
}

export class DeleteSeaServiceDataDto {
  @ApiProperty({ type: Boolean, example: true })
  deleted!: boolean;

  @ApiProperty({ type: String })
  id!: string;
}

export class DeleteSeaServiceEnvelopeDto {
  @ApiProperty({ type: Boolean, example: true })
  success!: true;

  @ApiProperty({ type: () => DeleteSeaServiceDataDto })
  data!: DeleteSeaServiceDataDto;

  @ApiProperty({ type: () => ResponseMetaDto })
  meta!: ResponseMetaDto;
}

export class SummaryWhoTheyAreDto {
  @ApiProperty({ type: String })
  fullName!: string;

  @ApiProperty({ type: Boolean })
  isStudent!: boolean;

  @ApiProperty({ type: String, nullable: true })
  headline!: string | null;

  @ApiProperty({ type: String })
  nationality!: string;

  @ApiProperty({ type: String, nullable: true })
  dateOfBirth!: string | null;

  @ApiProperty({ type: String, nullable: true })
  location!: string | null;

  @ApiProperty({ type: [String] })
  languages!: string[];

  @ApiProperty({ type: String, nullable: true })
  contactEmail!: string | null;

  @ApiProperty({ type: String, nullable: true })
  contactPhone!: string | null;
}

export class SummaryWhatTheyDoDto {
  @ApiProperty({ type: String, nullable: true })
  departmentName!: string | null;

  @ApiProperty({ type: String, nullable: true })
  rankName!: string | null;

  @ApiProperty({ type: [String] })
  vesselTypes!: string[];

  @ApiProperty({ type: String, nullable: true })
  availabilityDate!: string | null;

  @ApiProperty({ type: Number, nullable: true })
  expectedSalaryPaise!: number | null;

  @ApiProperty({ type: String })
  expectedSalaryCurrency!: string;

  @ApiProperty({ type: String })
  expectedSalaryPeriod!: string;

  @ApiProperty({ type: Number, nullable: true })
  yearsOfExperience!: number | null;

  @ApiProperty({ type: String, nullable: true })
  instituteName!: string | null;

  @ApiProperty({ type: String, nullable: true })
  courseName!: string | null;

  @ApiProperty({ type: String, nullable: true })
  expectedGraduationDate!: string | null;
}

export class AppliedJobSummaryDto {
  @ApiProperty({ type: String })
  applicationId!: string;

  @ApiProperty({ type: String })
  jobTitle!: string;

  @ApiProperty({ type: String })
  companyName!: string;

  @ApiProperty({ type: String })
  status!: string;

  @ApiProperty({ type: String })
  appliedAt!: string;
}

export class ProfileSummaryDataDto {
  @ApiProperty({ type: String })
  generatedAt!: string;

  @ApiProperty({ type: () => SummaryWhoTheyAreDto })
  whoTheyAre!: SummaryWhoTheyAreDto;

  @ApiProperty({ type: () => SummaryWhatTheyDoDto })
  whatTheyDo!: SummaryWhatTheyDoDto;

  @ApiProperty({ type: () => [SeaServiceItemDto] })
  seaServices!: SeaServiceItemDto[];

  @ApiProperty({ type: () => [AppliedJobSummaryDto] })
  whereTheyApplied!: AppliedJobSummaryDto[];
}

export class ProfileSummaryEnvelopeDto {
  @ApiProperty({ type: Boolean, example: true })
  success!: true;

  @ApiProperty({ type: () => ProfileSummaryDataDto })
  data!: ProfileSummaryDataDto;

  @ApiProperty({ type: () => ResponseMetaDto })
  meta!: ResponseMetaDto;
}
