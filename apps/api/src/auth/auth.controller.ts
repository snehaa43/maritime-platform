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
import { ConfigService } from '@nestjs/config';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { type Request, type Response } from 'express';
import {
  type AuthenticatedPrincipal,
  type AuthenticatedRequest,
  CurrentUser,
} from './decorators/current-user.decorator';
import { RequirePermissions } from './decorators/permissions.decorator';
import { Public } from './decorators/public.decorator';
import {
  ApiLoginWithPasswordDto,
  ApiLogoutDeviceDto,
  ApiRefreshSessionDto,
  ApiSetPasswordDto,
  ApiStartLinkIdentifierDto,
  ApiStartLoginOtpDto,
  ApiStartRegistrationOtpDto,
  ApiVerifyLinkIdentifierDto,
  ApiVerifyLoginOtpDto,
  ApiVerifyRegistrationOtpDto,
  AuthSessionEnvelopeDto,
  CsrfEnvelopeDto,
  LogoutEnvelopeDto,
  MeEnvelopeDto,
  OtpIssuedEnvelopeDto,
} from './dto/auth-swagger.dto';
import { AuthService } from './services/auth.service';
import { CSRF_COOKIE_NAME, PUBLIC_REFRESH_COOKIE_NAME, TokenService } from './tokens/token.service';
import { extractClientIp, extractDeviceId } from './utils/request-context';

@ApiTags('Auth')
@Controller({ path: 'auth', version: '1' })
export class AuthController {
  private readonly isProduction: boolean;

  constructor(
    private readonly authService: AuthService,
    private readonly tokenService: TokenService,
    configService: ConfigService,
  ) {
    this.isProduction = configService.get<string>('NODE_ENV') === 'production';
  }

  private getRequestContext(req: AuthenticatedRequest) {
    return {
      ipAddress: extractClientIp(req),
      deviceId: extractDeviceId(req),
      userAgent: req.header('user-agent') ?? null,
      requestId: req.requestId ?? null,
    };
  }

  @Public()
  @Get('csrf')
  @ApiOperation({ summary: 'Issue a double-submit CSRF cookie and token for web clients' })
  @ApiOkResponse({ type: CsrfEnvelopeDto })
  issueCsrfToken(@Res({ passthrough: true }) res: Response) {
    const csrfToken = this.tokenService.generateCsrfToken();
    res.cookie(CSRF_COOKIE_NAME, csrfToken, {
      httpOnly: false,
      secure: this.isProduction,
      sameSite: 'lax',
      path: '/',
      maxAge: 24 * 60 * 60 * 1000,
    });
    return { csrfToken };
  }

  @Public()
  @Post('register/start')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Start public registration by sending email or phone OTP' })
  @ApiOkResponse({ type: OtpIssuedEnvelopeDto })
  startRegistration(@Body() dto: ApiStartRegistrationOtpDto, @Req() req: AuthenticatedRequest) {
    return this.authService.startRegistrationOtp(dto, this.getRequestContext(req));
  }

  @Public()
  @Post('register/verify')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Verify registration OTP, create account, and issue session' })
  @ApiOkResponse({ type: AuthSessionEnvelopeDto })
  async verifyRegistration(
    @Body() dto: ApiVerifyRegistrationOtpDto,
    @Req() req: AuthenticatedRequest,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.verifyRegistrationOtp(dto, this.getRequestContext(req));
    this.tokenService.setPublicAuthCookies(
      res,
      result.tokens.accessToken,
      result.tokens.refreshToken,
    );
    return result;
  }

  @Public()
  @Post('login/otp/start')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Start public sign-in by sending email or phone OTP' })
  @ApiOkResponse({ type: OtpIssuedEnvelopeDto })
  startLoginOtp(@Body() dto: ApiStartLoginOtpDto, @Req() req: AuthenticatedRequest) {
    return this.authService.startLoginOtp(dto, this.getRequestContext(req));
  }

  @Public()
  @Post('login/otp/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify public sign-in OTP and issue session' })
  @ApiOkResponse({ type: AuthSessionEnvelopeDto })
  async verifyLoginOtp(
    @Body() dto: ApiVerifyLoginOtpDto,
    @Req() req: AuthenticatedRequest,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.verifyLoginOtp(dto, this.getRequestContext(req));
    this.tokenService.setPublicAuthCookies(
      res,
      result.tokens.accessToken,
      result.tokens.refreshToken,
    );
    return result;
  }

  @Public()
  @Post('login/password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Sign in with identifier and optional password (for users who set one)',
  })
  @ApiOkResponse({ type: AuthSessionEnvelopeDto })
  async loginWithPassword(
    @Body() dto: ApiLoginWithPasswordDto,
    @Req() req: AuthenticatedRequest,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.loginWithPassword(dto, this.getRequestContext(req));
    this.tokenService.setPublicAuthCookies(
      res,
      result.tokens.accessToken,
      result.tokens.refreshToken,
    );
    return result;
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate refresh token and issue a fresh access + refresh pair' })
  @ApiOkResponse({ type: AuthSessionEnvelopeDto })
  async refreshSession(
    @Body() dto: ApiRefreshSessionDto,
    @Req() req: Request & { requestId?: string },
    @Res({ passthrough: true }) res: Response,
  ) {
    const cookies = (req.cookies ?? {}) as Record<string, string | undefined>;
    const rawRefreshToken = dto.refreshToken || cookies[PUBLIC_REFRESH_COOKIE_NAME];
    if (!rawRefreshToken) {
      throw new UnauthorizedException({
        code: 'REFRESH_TOKEN_REQUIRED',
        message: 'Refresh token is required.',
      });
    }

    const result = await this.authService.refreshPublicSession(rawRefreshToken, {
      ipAddress: extractClientIp(req),
      userAgent: req.header('user-agent') ?? null,
      requestId: req.requestId ?? null,
    });

    this.tokenService.setPublicAuthCookies(
      res,
      result.tokens.accessToken,
      result.tokens.refreshToken,
    );
    return result;
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @RequirePermissions({ action: 'update', resource: 'auth:self' })
  @ApiOperation({ summary: 'Sign out current device or a specified device session' })
  @ApiOkResponse({ type: LogoutEnvelopeDto })
  async logout(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Body() dto: ApiLogoutDeviceDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const targetSessionId = dto.sessionId ?? user.sessionId;
    await this.authService.logoutDevice(targetSessionId, user.userId);
    if (targetSessionId === user.sessionId) {
      this.tokenService.clearPublicAuthCookies(res);
    }
    return { loggedOut: true };
  }

  @Post('logout-all')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @RequirePermissions({ action: 'update', resource: 'auth:self' })
  @ApiOperation({ summary: 'Sign out across all active devices' })
  @ApiOkResponse({ type: LogoutEnvelopeDto })
  async logoutAll(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Req() req: AuthenticatedRequest,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.logoutEverywhere(
      user.userId,
      this.getRequestContext(req),
    );
    this.tokenService.clearPublicAuthCookies(res);
    return { loggedOut: true, revokedCount: result.revokedCount };
  }

  @Get('me')
  @ApiBearerAuth()
  @RequirePermissions({ action: 'read', resource: 'auth:self' })
  @ApiOperation({ summary: 'Get authenticated account identity and active sessions' })
  @ApiOkResponse({ type: MeEnvelopeDto })
  getMe(@CurrentUser() user: AuthenticatedPrincipal) {
    return this.authService.getMe(user.userId);
  }

  @Post('link/start')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @RequirePermissions({ action: 'update', resource: 'auth:self' })
  @ApiOperation({ summary: 'Send OTP to link a second email or phone identifier' })
  @ApiOkResponse({ type: OtpIssuedEnvelopeDto })
  startLinkIdentifier(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Body() dto: ApiStartLinkIdentifierDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.authService.startLinkIdentifier(user.userId, dto, this.getRequestContext(req));
  }

  @Post('link/verify')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @RequirePermissions({ action: 'update', resource: 'auth:self' })
  @ApiOperation({ summary: 'Verify OTP and link second email or phone to current account' })
  verifyLinkIdentifier(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Body() dto: ApiVerifyLinkIdentifierDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.authService.verifyLinkIdentifier(user.userId, dto, this.getRequestContext(req));
  }

  @Post('password')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @RequirePermissions({ action: 'update', resource: 'auth:self' })
  @ApiOperation({ summary: 'Set or update optional account password' })
  setPassword(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Body() dto: ApiSetPasswordDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.authService.setPassword(user.userId, dto, this.getRequestContext(req));
  }
}
