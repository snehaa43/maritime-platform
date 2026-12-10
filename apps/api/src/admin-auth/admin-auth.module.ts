import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AdminAccountsController } from './admin-accounts.controller';
import { AdminAuthController } from './admin-auth.controller';
import { AdminAuthService } from './admin-auth.service';
import { TotpService } from './totp.service';

@Module({
  imports: [AuthModule],
  controllers: [AdminAuthController, AdminAccountsController],
  providers: [TotpService, AdminAuthService],
  exports: [TotpService, AdminAuthService],
})
export class AdminAuthModule {}
