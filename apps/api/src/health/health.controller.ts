import { Controller, Get, VERSION_NEUTRAL } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Public } from '../auth/decorators/public.decorator';
import { HealthEnvelopeDto, type HealthStatusDto } from './dto/health-response.dto';
import { HealthService } from './health.service';

@ApiTags('Health')
@Public()
@Controller({
  path: 'health',
  version: [VERSION_NEUTRAL, '1'],
})
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({
    summary: 'API and database health check',
    description: 'Verifies API liveness and Neon PostgreSQL connectivity via Prisma.',
  })
  @ApiOkResponse({
    description: 'API and database are healthy.',
    type: HealthEnvelopeDto,
  })
  @ApiServiceUnavailableResponse({
    description: 'Database connectivity check failed.',
  })
  async check(): Promise<HealthStatusDto> {
    return this.healthService.getHealth();
  }
}
