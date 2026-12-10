import { createHmac, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  type IStorageProvider,
  type PutObjectInput,
  type SignedUrlInput,
} from './storage-provider.interface';

@Injectable()
export class LocalDiskStorageAdapter implements IStorageProvider {
  private readonly baseDir: string;
  private readonly signingSecret: string;
  private readonly apiBaseUrl: string;

  constructor(configService: ConfigService) {
    const dir = configService.get<string>('STORAGE_LOCAL_DIR')?.trim() || '.storage/private';
    this.baseDir = resolve(process.cwd(), dir);
    this.signingSecret =
      configService.get<string>('STORAGE_SIGNED_URL_SECRET')?.trim() ||
      configService.getOrThrow<string>('CSRF_SECRET');
    const port = configService.get<number>('PORT') ?? 4000;
    this.apiBaseUrl =
      configService.get<string>('APP_API_URL')?.trim() || `http://localhost:${port}`;
  }

  private resolveSafePath(key: string): string {
    const normalizedKey = key.replace(/^\/+/, '');
    if (normalizedKey.length === 0 || normalizedKey.includes('..')) {
      throw new ForbiddenException({
        code: 'INVALID_STORAGE_KEY',
        message: 'Invalid storage object key.',
      });
    }
    const target = resolve(this.baseDir, normalizedKey);
    const prefix = this.baseDir.endsWith(sep) ? this.baseDir : `${this.baseDir}${sep}`;
    if (!target.startsWith(prefix)) {
      throw new ForbiddenException({
        code: 'INVALID_STORAGE_KEY',
        message: 'Storage key escapes private storage root.',
      });
    }
    return target;
  }

  private signPayload(key: string, expiresAtEpoch: number, fileName: string): string {
    return createHmac('sha256', this.signingSecret)
      .update(`${key}:${expiresAtEpoch}:${fileName}`, 'utf8')
      .digest('hex');
  }

  async putObject(input: PutObjectInput): Promise<void> {
    const fullPath = this.resolveSafePath(input.key);
    await mkdir(dirname(fullPath), { recursive: true });
    await writeFile(fullPath, input.buffer);
  }

  getSignedDownloadUrl(input: SignedUrlInput): Promise<string> {
    const expiresAtEpoch = Math.floor(Date.now() / 1000) + input.expiresInSeconds;
    const safeFileName = (input.fileName ?? 'document').replace(/[^\w.-]/g, '_');
    const sig = this.signPayload(input.key, expiresAtEpoch, safeFileName);
    const url = new URL(`${this.apiBaseUrl}/v1/storage/signed`);
    url.searchParams.set('key', input.key);
    url.searchParams.set('expires', String(expiresAtEpoch));
    url.searchParams.set('filename', safeFileName);
    url.searchParams.set('sig', sig);
    return Promise.resolve(url.toString());
  }

  async readSignedObject(params: {
    key: string;
    expires: string;
    filename: string;
    sig: string;
  }): Promise<{ buffer: Buffer; filename: string }> {
    const expiresAt = Number(params.expires);
    if (!Number.isFinite(expiresAt) || expiresAt < Math.floor(Date.now() / 1000)) {
      throw new ForbiddenException({
        code: 'SIGNED_URL_EXPIRED',
        message: 'Signed download URL has expired.',
      });
    }

    const expectedSig = this.signPayload(params.key, expiresAt, params.filename);
    const expectedBuf = Buffer.from(expectedSig, 'hex');
    const actualBuf = Buffer.from(params.sig, 'hex');
    if (expectedBuf.length !== actualBuf.length || !timingSafeEqual(expectedBuf, actualBuf)) {
      throw new ForbiddenException({
        code: 'SIGNED_URL_INVALID',
        message: 'Invalid signed download URL signature.',
      });
    }

    const fullPath = this.resolveSafePath(params.key);
    try {
      const buffer = await readFile(fullPath);
      return { buffer, filename: params.filename };
    } catch {
      throw new NotFoundException({
        code: 'STORAGE_OBJECT_NOT_FOUND',
        message: 'Stored object not found.',
      });
    }
  }

  async deleteObject(key: string): Promise<void> {
    const fullPath = this.resolveSafePath(key);
    await rm(fullPath, { force: true });
  }
}
