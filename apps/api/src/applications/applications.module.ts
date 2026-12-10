import { Module } from '@nestjs/common';
import { CompaniesModule } from '../companies/companies.module';
import {
  ApplicantApplicationsController,
  RecruiterApplicationsController,
} from './applications.controller';
import { ApplicationsService } from './applications.service';

@Module({
  imports: [CompaniesModule],
  controllers: [ApplicantApplicationsController, RecruiterApplicationsController],
  providers: [ApplicationsService],
  exports: [ApplicationsService],
})
export class ApplicationsModule {}
