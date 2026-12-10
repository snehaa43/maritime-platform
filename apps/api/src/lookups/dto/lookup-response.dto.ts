import { ApiProperty } from '@nestjs/swagger';
import { ResponseMetaDto } from '../../health/dto/health-response.dto';

export class DepartmentLookupDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String, example: 'DECK' })
  code!: string;

  @ApiProperty({ type: String, example: 'Deck Department' })
  name!: string;

  @ApiProperty({ type: Number, example: 10 })
  sortOrder!: number;
}

export class RankLookupDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String, example: 'MASTER' })
  code!: string;

  @ApiProperty({ type: String, example: 'Master / Captain' })
  name!: string;

  @ApiProperty({ type: String })
  departmentId!: string;

  @ApiProperty({ type: Boolean })
  isCadetOrStudent!: boolean;

  @ApiProperty({ type: Number })
  sortOrder!: number;
}

export class VesselTypeLookupDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String, example: 'LNG_LPG_CARRIER' })
  code!: string;

  @ApiProperty({ type: String, example: 'LNG / LPG Gas Carrier' })
  name!: string;

  @ApiProperty({ type: String, example: 'Gas' })
  category!: string;

  @ApiProperty({ type: Number })
  sortOrder!: number;
}

export class ProfileLookupsDataDto {
  @ApiProperty({ type: () => [DepartmentLookupDto] })
  departments!: DepartmentLookupDto[];

  @ApiProperty({ type: () => [RankLookupDto] })
  ranks!: RankLookupDto[];

  @ApiProperty({ type: () => [VesselTypeLookupDto] })
  vesselTypes!: VesselTypeLookupDto[];
}

export class ProfileLookupsEnvelopeDto {
  @ApiProperty({ type: Boolean, example: true })
  success!: true;

  @ApiProperty({ type: () => ProfileLookupsDataDto })
  data!: ProfileLookupsDataDto;

  @ApiProperty({ type: () => ResponseMetaDto })
  meta!: ResponseMetaDto;
}
