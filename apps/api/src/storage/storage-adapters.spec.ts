import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LocalDiskStorageAdapter } from './local-disk-storage.adapter';
import { S3CompatibleStorageAdapter } from './s3-compatible-storage.adapter';

describe('Storage Adapters (Local & S3-Compatible)', () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'maritime-storage-test-'));
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it('writes to local private disk, verifies HMAC signed URLs, and rejects tampering/traversal', async () => {
    const adapter = new LocalDiskStorageAdapter(
      new ConfigService({
        STORAGE_LOCAL_DIR: tempDir,
        STORAGE_SIGNED_URL_SECRET: 's'.repeat(64),
        PORT: 4000,
      }),
    );

    const payload = Buffer.from('%PDF-1.4\ntest registration doc\n');
    await adapter.putObject({
      key: 'companies/comp_1/cert.pdf',
      buffer: payload,
      mimeType: 'application/pdf',
    });

    const signed = await adapter.getSignedDownloadUrl({
      key: 'companies/comp_1/cert.pdf',
      expiresInSeconds: 300,
      fileName: 'cert.pdf',
    });
    const url = new URL(signed);
    const readBack = await adapter.readSignedObject({
      key: url.searchParams.get('key')!,
      expires: url.searchParams.get('expires')!,
      filename: url.searchParams.get('filename')!,
      sig: url.searchParams.get('sig')!,
    });
    expect(readBack.buffer.toString('utf8')).toContain('%PDF-1.4');

    await expect(
      adapter.readSignedObject({
        key: url.searchParams.get('key')!,
        expires: url.searchParams.get('expires')!,
        filename: url.searchParams.get('filename')!,
        sig: 'deadbeef',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);

    await expect(
      adapter.putObject({
        key: '../../etc/passwd',
        buffer: payload,
        mimeType: 'application/pdf',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('generates SigV4 presigned GET URLs for S3/R2 compatible storage', async () => {
    const s3 = new S3CompatibleStorageAdapter(
      new ConfigService({
        STORAGE_S3_ENDPOINT: 'https://account123.r2.cloudflarestorage.com',
        STORAGE_S3_BUCKET: 'maritime-private',
        STORAGE_S3_REGION: 'auto',
        STORAGE_S3_ACCESS_KEY_ID: 'AKIAIOSFODNN7EXAMPLE',
        STORAGE_S3_SECRET_ACCESS_KEY: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
      }),
    );

    const signed = await s3.getSignedDownloadUrl({
      key: 'companies/comp_1/incorporation.pdf',
      expiresInSeconds: 300,
      fileName: 'incorporation.pdf',
    });
    const parsed = new URL(signed);
    expect(parsed.searchParams.get('X-Amz-Algorithm')).toBe('AWS4-HMAC-SHA256');
    expect(parsed.searchParams.get('X-Amz-Signature')).toMatch(/^[a-f0-9]{64}$/);
  });
});
