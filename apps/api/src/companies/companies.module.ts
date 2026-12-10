import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CompaniesController } from './companies.controller';
import { CompaniesService } from './companies.service';
import { VerifiedCompanyGuard } from './guards/verified-company.guard';

@Module({
  imports: [AuthModule],
  controllers: [CompaniesController],
  providers: [CompaniesService, VerifiedCompanyGuard],
  exports: [CompaniesService, VerifiedCompanyGuard],
})
export class CompaniesModule {}
