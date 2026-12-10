import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LocalDiskStorageAdapter } from './local-disk-storage.adapter';
import { S3CompatibleStorageAdapter } from './s3-compatible-storage.adapter';
import { StorageController } from './storage.controller';
import { STORAGE_PROVIDER } from './storage-provider.interface';

@Global()
@Module({
  controllers: [StorageController],
  providers: [
    LocalDiskStorageAdapter,
    S3CompatibleStorageAdapter,
    {
      provide: STORAGE_PROVIDER,
      inject: [ConfigService, LocalDiskStorageAdapter, S3CompatibleStorageAdapter],
      useFactory: (
        configService: ConfigService,
        localAdapter: LocalDiskStorageAdapter,
        s3Adapter: S3CompatibleStorageAdapter,
      ) => (configService.get<string>('STORAGE_DRIVER') === 's3' ? s3Adapter : localAdapter),
    },
  ],
  exports: [STORAGE_PROVIDER],
})
export class StorageModule {}
