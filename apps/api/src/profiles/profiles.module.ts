import { Module } from '@nestjs/common';
import { ProfilePdfService } from './profile-pdf.service';
import { ProfilesController } from './profiles.controller';
import { ProfilesService } from './profiles.service';

@Module({
  controllers: [ProfilesController],
  providers: [ProfilesService, ProfilePdfService],
  exports: [ProfilesService],
})
export class ProfilesModule {}
