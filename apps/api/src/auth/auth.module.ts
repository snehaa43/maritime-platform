import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { CryptoService } from './crypto/crypto.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RbacGuard } from './guards/rbac.guard';
import { AuthService } from './services/auth.service';
import { OtpService } from './services/otp.service';
import { SessionService } from './services/session.service';
import { TokenService } from './tokens/token.service';

@Module({
  controllers: [AuthController],
  providers: [
    CryptoService,
    TokenService,
    OtpService,
    SessionService,
    AuthService,
    JwtAuthGuard,
    RbacGuard,
  ],
  exports: [CryptoService, TokenService, OtpService, SessionService, JwtAuthGuard, RbacGuard],
})
export class AuthModule {}
