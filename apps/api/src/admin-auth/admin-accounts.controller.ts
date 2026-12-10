import { Body, Controller, HttpCode, HttpStatus, Param, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminRoute } from '../auth/decorators/admin-route.decorator';
import {
  type AuthenticatedPrincipal,
  type AuthenticatedRequest,
  CurrentUser,
} from '../auth/decorators/current-user.decorator';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { Public } from '../auth/decorators/public.decorator';
import {
  ApiAcceptAdminInviteDto,
  ApiCreateAdminInviteDto,
  ApiReasonBodyDto,
} from '../auth/dto/auth-swagger.dto';
import { extractClientIp, extractDeviceId } from '../auth/utils/request-context';
import { AdminAuthService } from './admin-auth.service';

@ApiTags('Admin Accounts')
@AdminRoute()
@Controller({ path: 'admin/accounts', version: '1' })
export class AdminAccountsController {
  constructor(private readonly adminAuthService: AdminAuthService) {}

  private getRequestContext(req: AuthenticatedRequest) {
    return {
      ipAddress: extractClientIp(req),
      deviceId: extractDeviceId(req),
      userAgent: req.header('user-agent') ?? null,
      requestId: req.requestId ?? null,
    };
  }

  @Post('invites')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @RequirePermissions({ action: 'manage', resource: 'admin:invites' })
  @ApiOperation({ summary: 'Create and email an admin invitation (Super Admin only)' })
  createInvite(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Body() dto: ApiCreateAdminInviteDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.adminAuthService.createInvite(user.userId, dto, this.getRequestContext(req));
  }

  @Public()
  @Post('invites/accept')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Accept an admin invitation token and set password' })
  acceptInvite(@Body() dto: ApiAcceptAdminInviteDto, @Req() req: AuthenticatedRequest) {
    return this.adminAuthService.acceptInvite(dto, this.getRequestContext(req));
  }

  @Post(':userId/mfa/reset')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @RequirePermissions({ action: 'manage', resource: 'admin:mfa' })
  @ApiOperation({ summary: 'Reset TOTP MFA for another admin (Super Admin only)' })
  resetAdminMfa(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param('userId') targetUserId: string,
    @Body() dto: ApiReasonBodyDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.adminAuthService.resetAdminMfa(
      user.userId,
      targetUserId,
      dto.reason,
      this.getRequestContext(req),
    );
  }

  @Post(':userId/suspend')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @RequirePermissions({ action: 'manage', resource: 'admin:support' })
  @ApiOperation({ summary: 'Suspend an account and force-revoke all active sessions' })
  suspendUser(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param('userId') targetUserId: string,
    @Body() dto: ApiReasonBodyDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.adminAuthService.suspendUser(
      user.userId,
      user.role,
      targetUserId,
      dto.reason,
      this.getRequestContext(req),
    );
  }

  @Post(':userId/reactivate')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @RequirePermissions({ action: 'manage', resource: 'admin:support' })
  @ApiOperation({ summary: 'Reactivate a suspended user account' })
  reactivateUser(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param('userId') targetUserId: string,
    @Body() dto: ApiReasonBodyDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.adminAuthService.reactivateUser(
      user.userId,
      user.role,
      targetUserId,
      dto.reason,
      this.getRequestContext(req),
    );
  }

  @Post(':userId/force-signout')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @RequirePermissions({ action: 'manage', resource: 'admin:support' })
  @ApiOperation({ summary: 'Force sign-out across all sessions for a user' })
  forceSignOut(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param('userId') targetUserId: string,
    @Body() dto: ApiReasonBodyDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.adminAuthService.forceSignOutUser(
      user.userId,
      user.role,
      targetUserId,
      dto.reason,
      this.getRequestContext(req),
    );
  }
}
