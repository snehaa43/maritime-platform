import { Injectable } from '@nestjs/common';
import {
  type IStorageProvider,
  type PutObjectInput,
  type SignedUrlInput,
} from './storage-provider.interface';

export interface FakeStoredObject {
  buffer: Buffer;
  mimeType: string;
}

/**
 * In-memory private storage simulator for automated test suites.
 */
@Injectable()
export class FakeStorageProvider implements IStorageProvider {
  public readonly objects = new Map<string, FakeStoredObject>();

  putObject(input: PutObjectInput): Promise<void> {
    this.objects.set(input.key, { buffer: input.buffer, mimeType: input.mimeType });
    return Promise.resolve();
  }

  getSignedDownloadUrl(input: SignedUrlInput): Promise<string> {
    const encodedKey = encodeURIComponent(input.key);
    return Promise.resolve(
      `https://fake-storage.example.test/signed?key=${encodedKey}&expiresIn=${input.expiresInSeconds}`,
    );
  }

  deleteObject(key: string): Promise<void> {
    this.objects.delete(key);
    return Promise.resolve();
  }

  clear(): void {
    this.objects.clear();
  }
}
