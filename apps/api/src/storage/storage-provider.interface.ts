export const STORAGE_PROVIDER = Symbol('STORAGE_PROVIDER');

export interface PutObjectInput {
  key: string;
  buffer: Buffer;
  mimeType: string;
}

export interface SignedUrlInput {
  key: string;
  expiresInSeconds: number;
  fileName?: string;
}

export interface IStorageProvider {
  putObject(input: PutObjectInput): Promise<void>;
  getSignedDownloadUrl(input: SignedUrlInput): Promise<string>;
  deleteObject(key: string): Promise<void>;
}
