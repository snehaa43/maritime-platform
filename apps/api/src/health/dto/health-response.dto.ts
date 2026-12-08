import { ApiProperty } from '@nestjs/swagger';

export class HealthStatusDto {
  @ApiProperty({ type: String, example: 'ok', enum: ['ok'] })
  status!: 'ok';

  @ApiProperty({ type: String, example: 'up', enum: ['up'] })
  database!: 'up';

  @ApiProperty({ type: String, example: '0.1.0' })
  version!: string;

  @ApiProperty({ type: String, example: '2026-12-08T09:00:00.000Z' })
  timestamp!: string;

  @ApiProperty({ type: Number, example: 12.34 })
  uptimeSeconds!: number;
}

export class ResponseMetaDto {
  @ApiProperty({ type: String, example: '2026-12-08T09:00:00.000Z' })
  timestamp!: string;

  @ApiProperty({ type: String, example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  requestId!: string;
}

export class HealthEnvelopeDto {
  @ApiProperty({ type: Boolean, example: true })
  success!: true;

  @ApiProperty({ type: () => HealthStatusDto })
  data!: HealthStatusDto;

  @ApiProperty({ type: () => ResponseMetaDto })
  meta!: ResponseMetaDto;
}
