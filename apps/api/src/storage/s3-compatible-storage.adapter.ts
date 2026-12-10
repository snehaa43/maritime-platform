import { createHash, createHmac } from 'node:crypto';
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  type IStorageProvider,
  type PutObjectInput,
  type SignedUrlInput,
} from './storage-provider.interface';

function sha256Hex(value: Buffer | string): string {
  return createHash('sha256').update(value).digest('hex');
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return createHmac('sha256', key).update(data, 'utf8').digest();
}

function encodeRfc3986(value: string): string {
  return encodeURIComponent(value).replace(
    /[!'()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

/**
 * Zero-dependency S3 / Cloudflare R2 adapter using AWS Signature Version 4.
 */
@Injectable()
export class S3CompatibleStorageAdapter implements IStorageProvider {
  private readonly endpoint: string | undefined;
  private readonly bucket: string | undefined;
  private readonly region: string;
  private readonly accessKeyId: string | undefined;
  private readonly secretAccessKey: string | undefined;

  constructor(configService: ConfigService) {
    this.endpoint = configService.get<string>('STORAGE_S3_ENDPOINT')?.trim() || undefined;
    this.bucket = configService.get<string>('STORAGE_S3_BUCKET')?.trim() || undefined;
    this.region = configService.get<string>('STORAGE_S3_REGION')?.trim() || 'auto';
    this.accessKeyId = configService.get<string>('STORAGE_S3_ACCESS_KEY_ID')?.trim() || undefined;
    this.secretAccessKey =
      configService.get<string>('STORAGE_S3_SECRET_ACCESS_KEY')?.trim() || undefined;
  }

  private assertConfigured() {
    if (!this.endpoint || !this.bucket || !this.accessKeyId || !this.secretAccessKey) {
      throw new ServiceUnavailableException({
        code: 'STORAGE_S3_NOT_CONFIGURED',
        message:
          'S3 storage adapter requires STORAGE_S3_ENDPOINT, STORAGE_S3_BUCKET, STORAGE_S3_ACCESS_KEY_ID, and STORAGE_S3_SECRET_ACCESS_KEY.',
      });
    }
    return {
      endpoint: this.endpoint.replace(/\/+$/, ''),
      bucket: this.bucket,
      region: this.region,
      accessKeyId: this.accessKeyId,
      secretAccessKey: this.secretAccessKey,
    };
  }

  private formatAmzDate(date: Date): { amzDate: string; dateStamp: string } {
    const iso = date.toISOString().replace(/[:-]|\.\d{3}/g, '');
    return { amzDate: iso, dateStamp: iso.slice(0, 8) };
  }

  private deriveSigningKey(secretKey: string, dateStamp: string, region: string): Buffer {
    const kDate = hmacSha256(`AWS4${secretKey}`, dateStamp);
    const kRegion = hmacSha256(kDate, region);
    const kService = hmacSha256(kRegion, 's3');
    return hmacSha256(kService, 'aws4_request');
  }

  private buildObjectUrl(endpoint: string, bucket: string, key: string): URL {
    const cleanKey = key
      .replace(/^\/+/, '')
      .split('/')
      .map((seg) => encodeRfc3986(seg))
      .join('/');
    return new URL(`${endpoint}/${encodeRfc3986(bucket)}/${cleanKey}`);
  }

  async putObject(input: PutObjectInput): Promise<void> {
    const cfg = this.assertConfigured();
    const url = this.buildObjectUrl(cfg.endpoint, cfg.bucket, input.key);
    const { amzDate, dateStamp } = this.formatAmzDate(new Date());
    const payloadHash = sha256Hex(input.buffer);

    const canonicalHeaders = `content-type:${input.mimeType}\nhost:${url.host}\nx-amz-content-sha256:${payloadHash}\nx-amz-date:${amzDate}\n`;
    const signedHeaders = 'content-type;host;x-amz-content-sha256;x-amz-date';
    const canonicalRequest = [
      'PUT',
      url.pathname,
      '',
      canonicalHeaders,
      signedHeaders,
      payloadHash,
    ].join('\n');

    const credentialScope = `${dateStamp}/${cfg.region}/s3/aws4_request`;
    const stringToSign = [
      'AWS4-HMAC-SHA256',
      amzDate,
      credentialScope,
      sha256Hex(canonicalRequest),
    ].join('\n');

    const signature = createHmac(
      'sha256',
      this.deriveSigningKey(cfg.secretAccessKey, dateStamp, cfg.region),
    )
      .update(stringToSign, 'utf8')
      .digest('hex');

    const response = await fetch(url.toString(), {
      method: 'PUT',
      headers: {
        'Content-Type': input.mimeType,
        'x-amz-content-sha256': payloadHash,
        'x-amz-date': amzDate,
        Authorization: `AWS4-HMAC-SHA256 Credential=${cfg.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
      },
      body: new Uint8Array(input.buffer),
    });

    if (!response.ok) {
      throw new ServiceUnavailableException({
        code: 'STORAGE_UPLOAD_FAILED',
        message: `S3 upload failed with HTTP status ${response.status}.`,
      });
    }
  }

  getSignedDownloadUrl(input: SignedUrlInput): Promise<string> {
    const cfg = this.assertConfigured();
    const url = this.buildObjectUrl(cfg.endpoint, cfg.bucket, input.key);
    const { amzDate, dateStamp } = this.formatAmzDate(new Date());
    const credentialScope = `${dateStamp}/${cfg.region}/s3/aws4_request`;

    const queryEntries: Array<[string, string]> = [
      ['X-Amz-Algorithm', 'AWS4-HMAC-SHA256'],
      ['X-Amz-Credential', `${cfg.accessKeyId}/${credentialScope}`],
      ['X-Amz-Date', amzDate],
      ['X-Amz-Expires', String(Math.max(1, Math.min(3600, input.expiresInSeconds)))],
      ['X-Amz-SignedHeaders', 'host'],
    ];
    if (input.fileName) {
      queryEntries.push([
        'response-content-disposition',
        `attachment; filename="${input.fileName.replace(/"/g, '')}"`,
      ]);
    }
    queryEntries.sort((a, b) => a[0].localeCompare(b[0]));

    const canonicalQuery = queryEntries
      .map(([k, v]) => `${encodeRfc3986(k)}=${encodeRfc3986(v)}`)
      .join('&');

    const canonicalRequest = [
      'GET',
      url.pathname,
      canonicalQuery,
      `host:${url.host}\n`,
      'host',
      'UNSIGNED-PAYLOAD',
    ].join('\n');

    const stringToSign = [
      'AWS4-HMAC-SHA256',
      amzDate,
      credentialScope,
      sha256Hex(canonicalRequest),
    ].join('\n');

    const signature = createHmac(
      'sha256',
      this.deriveSigningKey(cfg.secretAccessKey, dateStamp, cfg.region),
    )
      .update(stringToSign, 'utf8')
      .digest('hex');

    url.search = `${canonicalQuery}&X-Amz-Signature=${signature}`;
    return Promise.resolve(url.toString());
  }

  async deleteObject(key: string): Promise<void> {
    const cfg = this.assertConfigured();
    const url = this.buildObjectUrl(cfg.endpoint, cfg.bucket, key);
    const { amzDate, dateStamp } = this.formatAmzDate(new Date());
    const payloadHash = sha256Hex('');
    const canonicalHeaders = `host:${url.host}\nx-amz-content-sha256:${payloadHash}\nx-amz-date:${amzDate}\n`;
    const signedHeaders = 'host;x-amz-content-sha256;x-amz-date';
    const canonicalRequest = [
      'DELETE',
      url.pathname,
      '',
      canonicalHeaders,
      signedHeaders,
      payloadHash,
    ].join('\n');

    const credentialScope = `${dateStamp}/${cfg.region}/s3/aws4_request`;
    const stringToSign = [
      'AWS4-HMAC-SHA256',
      amzDate,
      credentialScope,
      sha256Hex(canonicalRequest),
    ].join('\n');

    const signature = createHmac(
      'sha256',
      this.deriveSigningKey(cfg.secretAccessKey, dateStamp, cfg.region),
    )
      .update(stringToSign, 'utf8')
      .digest('hex');

    await fetch(url.toString(), {
      method: 'DELETE',
      headers: {
        'x-amz-content-sha256': payloadHash,
        'x-amz-date': amzDate,
        Authorization: `AWS4-HMAC-SHA256 Credential=${cfg.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
      },
    });
  }
}
