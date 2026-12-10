import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { type Request, type Response } from 'express';
import { AdminRoute } from '../auth/decorators/admin-route.decorator';
import {
  type AuthenticatedPrincipal,
  type AuthenticatedRequest,
  CurrentUser,
} from '../auth/decorators/current-user.decorator';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { Public } from '../auth/decorators/public.decorator';
import {
  ApiAdminLoginStartDto,
  ApiAdminLoginVerifyOtpDto,
  ApiAdminTotpVerifyDto,
  ApiRefreshSessionDto,
} from '../auth/dto/auth-swagger.dto';
import { TokenService } from '../auth/tokens/token.service';
import { extractClientIp, extractDeviceId } from '../auth/utils/request-context';
import { AdminAuthService } from './admin-auth.service';

@ApiTags('Admin Auth')
@AdminRoute()
@Controller({ path: 'admin/auth', version: '1' })
export class AdminAuthController {
  constructor(
    private readonly adminAuthService: AdminAuthService,
    private readonly tokenService: TokenService,
  ) {}

  private getRequestContext(req: AuthenticatedRequest) {
    return {
      ipAddress: extractClientIp(req),
      deviceId: extractDeviceId(req),
      userAgent: req.header('user-agent') ?? null,
      requestId: req.requestId ?? null,
    };
  }

  @Public()
  @Post('login/start')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Admin login step 1: verify email + password and dispatch email OTP' })
  startLogin(@Body() dto: ApiAdminLoginStartDto, @Req() req: AuthenticatedRequest) {
    return this.adminAuthService.startLogin(dto, this.getRequestContext(req));
  }

  @Public()
  @Post('login/verify-otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Admin login step 2: verify email OTP and begin/check TOTP MFA' })
  verifyLoginOtp(@Body() dto: ApiAdminLoginVerifyOtpDto, @Req() req: AuthenticatedRequest) {
    return this.adminAuthService.verifyLoginOtp(dto, this.getRequestContext(req));
  }

  @Public()
  @Post('login/verify-mfa')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Admin login step 3: verify TOTP or recovery code and issue admin session',
  })
  async verifyMfa(
    @Body() dto: ApiAdminTotpVerifyDto,
    @Req() req: AuthenticatedRequest,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.adminAuthService.verifyMfaAndCreateSession(
      dto,
      this.getRequestContext(req),
    );
    this.tokenService.setAdminAuthCookies(
      res,
      result.tokens.accessToken,
      result.tokens.refreshToken,
    );
    return result;
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate admin refresh token' })
  async refresh(
    @Body() dto: ApiRefreshSessionDto,
    @Req() req: Request & { requestId?: string },
    @Res({ passthrough: true }) res: Response,
  ) {
    const cookies = (req.cookies ?? {}) as Record<string, string | undefined>;
    const rawRefresh = dto.refreshToken || cookies[this.tokenService.adminRefreshCookieName];
    if (!rawRefresh) {
      throw new UnauthorizedException({
        code: 'REFRESH_TOKEN_REQUIRED',
        message: 'Admin refresh token is required.',
      });
    }

    const result = await this.adminAuthService.refreshAdminSession(rawRefresh, {
      ipAddress: extractClientIp(req),
      userAgent: req.header('user-agent') ?? null,
      requestId: req.requestId ?? null,
    });
    this.tokenService.setAdminAuthCookies(
      res,
      result.tokens.accessToken,
      result.tokens.refreshToken,
    );
    return result;
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @RequirePermissions({ action: 'read', resource: 'admin:dashboard' })
  @ApiOperation({ summary: 'Sign out current admin session' })
  async logout(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.adminAuthService.logoutAdmin(user.sessionId, user.userId);
    this.tokenService.clearAdminAuthCookies(res);
    return { loggedOut: true };
  }

  @Get('me')
  @ApiBearerAuth()
  @RequirePermissions({ action: 'read', resource: 'admin:dashboard' })
  @ApiOperation({ summary: 'Get authenticated admin identity' })
  getAdminMe(@CurrentUser() user: AuthenticatedPrincipal) {
    return this.adminAuthService.getAdminMe(user.userId);
  }
}
