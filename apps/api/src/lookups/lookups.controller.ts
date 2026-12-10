import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/decorators/public.decorator';
import { ProfileLookupsEnvelopeDto } from './dto/lookup-response.dto';
import { LookupsService } from './lookups.service';

@ApiTags('Lookups')
@Controller({ path: 'lookups', version: '1' })
export class LookupsController {
  constructor(private readonly lookupsService: LookupsService) {}

  @Public()
  @Get('profile-options')
  @ApiOperation({
    summary: 'List active database-backed departments, ranks, and vessel types',
  })
  @ApiOkResponse({ type: ProfileLookupsEnvelopeDto })
  getProfileOptions() {
    return this.lookupsService.getProfileOptions();
  }
}
