import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Res,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiProduces, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@maritime/db';
import { type Response } from 'express';
import {
  type AuthenticatedPrincipal,
  CurrentUser,
} from '../auth/decorators/current-user.decorator';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import {
  ApiCreateSeaServiceDto,
  ApiUpdateSeaServiceDto,
  ApiUpsertApplicantProfileDto,
  ApplicantProfileEnvelopeDto,
  DeleteSeaServiceEnvelopeDto,
  ProfileSummaryEnvelopeDto,
  SeaServiceListEnvelopeDto,
  SeaServiceSingleEnvelopeDto,
} from './dto/profile-swagger.dto';
import { ProfilesService } from './profiles.service';

@ApiTags('Applicant Profile')
@ApiBearerAuth()
@Roles(UserRole.APPLICANT)
@RequirePermissions({ action: 'read', resource: 'applicant:portal' })
@Controller({ path: 'applicants/me', version: '1' })
export class ProfilesController {
  constructor(private readonly profilesService: ProfilesService) {}

  @Get('profile')
  @ApiOperation({ summary: 'Get authenticated applicant profile and unmasked contact details' })
  @ApiOkResponse({ type: ApplicantProfileEnvelopeDto })
  getMyProfile(@CurrentUser() user: AuthenticatedPrincipal) {
    return this.profilesService.getMyProfile(user.userId);
  }

  @Put('profile')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Create or update authenticated applicant profile' })
  @ApiOkResponse({ type: ApplicantProfileEnvelopeDto })
  upsertMyProfile(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Body() dto: ApiUpsertApplicantProfileDto,
  ) {
    return this.profilesService.upsertMyProfile(user.userId, dto);
  }

  @Get('sea-services')
  @ApiOperation({ summary: 'List own sea service history entries' })
  @ApiOkResponse({ type: SeaServiceListEnvelopeDto })
  listMySeaServices(@CurrentUser() user: AuthenticatedPrincipal) {
    return this.profilesService.listMySeaServices(user.userId);
  }

  @Post('sea-services')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add a sea service entry to own applicant profile' })
  @ApiOkResponse({ type: SeaServiceSingleEnvelopeDto })
  createMySeaService(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Body() dto: ApiCreateSeaServiceDto,
  ) {
    return this.profilesService.createMySeaService(user.userId, dto);
  }

  @Patch('sea-services/:seaServiceId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update an existing sea service entry owned by the caller' })
  @ApiOkResponse({ type: SeaServiceSingleEnvelopeDto })
  updateMySeaService(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param('seaServiceId') seaServiceId: string,
    @Body() dto: ApiUpdateSeaServiceDto,
  ) {
    return this.profilesService.updateMySeaService(user.userId, seaServiceId, dto);
  }

  @Delete('sea-services/:seaServiceId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete an existing sea service entry owned by the caller' })
  @ApiOkResponse({ type: DeleteSeaServiceEnvelopeDto })
  deleteMySeaService(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param('seaServiceId') seaServiceId: string,
  ) {
    return this.profilesService.deleteMySeaService(user.userId, seaServiceId);
  }

  @Get('summary')
  @ApiOperation({
    summary: 'Get applicant profile summary (who they are, what they do, applied jobs)',
  })
  @ApiOkResponse({ type: ProfileSummaryEnvelopeDto })
  getMyProfileSummary(@CurrentUser() user: AuthenticatedPrincipal) {
    return this.profilesService.getMyProfileSummary(user.userId);
  }

  @Get('summary/pdf')
  @ApiProduces('application/pdf')
  @ApiOperation({ summary: 'Export applicant profile summary as downloadable PDF' })
  async exportMyProfilePdf(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Res() res: Response,
  ): Promise<void> {
    const pdfBuffer = await this.profilesService.exportMyProfilePdf(user.userId);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="maritime-profile-summary.pdf"');
    res.setHeader('Content-Length', String(pdfBuffer.length));
    res.send(pdfBuffer);
  }
}
