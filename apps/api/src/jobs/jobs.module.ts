import { Module } from '@nestjs/common';
import { CompaniesModule } from '../companies/companies.module';
import { PublicJobsController, RecruiterJobsController } from './jobs.controller';
import { JobsService } from './jobs.service';

@Module({
  imports: [CompaniesModule],
  controllers: [PublicJobsController, RecruiterJobsController],
  providers: [JobsService],
  exports: [JobsService],
})
export class JobsModule {}
