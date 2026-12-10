import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@maritime/db';
import {
  type AuthenticatedPrincipal,
  CurrentUser,
} from '../auth/decorators/current-user.decorator';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import {
  type CompanyAuthenticatedRequest,
  VerifiedCompanyGuard,
} from '../companies/guards/verified-company.guard';
import { ApplicationsService } from './applications.service';
import {
  ApiCreateApplicationDto,
  ApiRecruiterApplicationsQueryDto,
  ApiUpdateApplicationStageDto,
  ApplicantApplicationDetailEnvelopeDto,
  type ApplicantApplicationItemDto,
  ApplicantApplicationListEnvelopeDto,
  RecruiterApplicationDetailEnvelopeDto,
  type RecruiterApplicationItemDto,
  type RecruiterApplicationListDataDto,
  RecruiterApplicationListEnvelopeDto,
} from './dto/application-swagger.dto';

@ApiTags('Applicant Applications')
@ApiBearerAuth()
@Roles(UserRole.APPLICANT)
@RequirePermissions({ action: 'read', resource: 'applicant:portal' })
@Controller()
export class ApplicantApplicationsController {
  constructor(private readonly applicationsService: ApplicationsService) {}

  @Post('jobs/:jobId/apply')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'One-tap apply to an open verified job using the applicant profile' })
  @ApiOkResponse({ type: ApplicantApplicationDetailEnvelopeDto })
  async applyToJob(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param('jobId') jobId: string,
    @Body() dto: ApiCreateApplicationDto,
  ): Promise<ApplicantApplicationItemDto> {
    return this.applicationsService.applyToJob(user.userId, jobId, dto);
  }

  @Get('applicants/me/applications')
  @ApiOperation({
    summary: 'List authenticated applicant job applications with status, viewedAt, and timeline',
  })
  @ApiOkResponse({ type: ApplicantApplicationListEnvelopeDto })
  async listMyApplications(
    @CurrentUser() user: AuthenticatedPrincipal,
  ): Promise<ApplicantApplicationItemDto[]> {
    return this.applicationsService.listMyApplications(user.userId);
  }

  @Post('applicants/me/applications/:applicationId/withdraw')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Withdraw an active applicant job application' })
  @ApiOkResponse({ type: ApplicantApplicationDetailEnvelopeDto })
  async withdrawMyApplication(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param('applicationId') applicationId: string,
  ): Promise<ApplicantApplicationItemDto> {
    return this.applicationsService.withdrawMyApplication(user.userId, applicationId);
  }
}

@ApiTags('Recruiter Pipeline')
@ApiBearerAuth()
@UseGuards(VerifiedCompanyGuard)
@Controller('recruiter')
export class RecruiterApplicationsController {
  constructor(private readonly applicationsService: ApplicationsService) {}

  @Get('jobs/:jobId/applications')
  @ApiOperation({ summary: 'List paginated applications for an owned verified-company job' })
  @ApiOkResponse({ type: RecruiterApplicationListEnvelopeDto })
  async listCompanyJobApplications(
    @Req() req: CompanyAuthenticatedRequest,
    @Param('jobId') jobId: string,
    @Query() query: ApiRecruiterApplicationsQueryDto,
  ): Promise<RecruiterApplicationListDataDto> {
    return this.applicationsService.listCompanyJobApplications(
      req.companyContext!.companyId,
      jobId,
      query,
    );
  }

  @Get('applications/:applicationId')
  @ApiOperation({
    summary: 'Get application detail for own company (automatically transitions NEW -> VIEWED)',
  })
  @ApiOkResponse({ type: RecruiterApplicationDetailEnvelopeDto })
  async getCompanyApplicationDetail(
    @Req() req: CompanyAuthenticatedRequest,
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param('applicationId') applicationId: string,
  ): Promise<RecruiterApplicationItemDto> {
    return this.applicationsService.getCompanyApplicationDetail(
      req.companyContext!.companyId,
      user.userId,
      applicationId,
    );
  }

  @Patch('applications/:applicationId/stage')
  @ApiOperation({
    summary:
      'Advance recruiter pipeline stage, update notes/tags, and record mapped applicant status history',
  })
  @ApiOkResponse({ type: RecruiterApplicationDetailEnvelopeDto })
  async updateCompanyApplicationStage(
    @Req() req: CompanyAuthenticatedRequest,
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param('applicationId') applicationId: string,
    @Body() dto: ApiUpdateApplicationStageDto,
  ): Promise<RecruiterApplicationItemDto> {
    return this.applicationsService.updateCompanyApplicationStage(
      req.companyContext!.companyId,
      user.userId,
      applicationId,
      dto,
    );
  }
}
