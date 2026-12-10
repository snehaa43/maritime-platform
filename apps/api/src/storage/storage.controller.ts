import { Controller, Get, Query, Res } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { type Response } from 'express';
import { Public } from '../auth/decorators/public.decorator';
import { LocalDiskStorageAdapter } from './local-disk-storage.adapter';

@ApiTags('Storage')
@Controller({ path: 'storage', version: '1' })
export class StorageController {
  constructor(private readonly localDiskStorage: LocalDiskStorageAdapter) {}

  @Public()
  @Get('signed')
  @ApiOperation({
    summary: 'Download private object from local development disk storage using HMAC signed token',
  })
  async downloadSigned(
    @Query('key') key: string,
    @Query('expires') expires: string,
    @Query('filename') filename: string,
    @Query('sig') sig: string,
    @Res() res: Response,
  ): Promise<void> {
    const file = await this.localDiskStorage.readSignedObject({
      key: key ?? '',
      expires: expires ?? '',
      filename: filename ?? 'document',
      sig: sig ?? '',
    });

    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${file.filename.replace(/"/g, '')}"`,
    );
    res.setHeader('Content-Length', String(file.buffer.length));
    res.send(file.buffer);
  }
}
