import { LocalStorageProvider } from "./local";

export interface SaveImageInput {
  buffer: Buffer;
  extension: "jpg" | "png" | "webp";
  mimeType: "image/jpeg" | "image/png" | "image/webp";
}

export interface SaveImageResult {
  /** Stored filename or object key */
  key: string;
  /** Publicly accessible URL path (e.g. /media/<uuid>.webp or https://cdn.../...) */
  url: string;
}

/**
 * Storage abstraction layer.
 * To migrate to S3 / Cloudflare R2 / MinIO in the future, implement this interface
 * in a new adapter file (e.g. `s3.ts`) and return it from `getStorageProvider()`.
 */
export interface StorageProvider {
  saveImage(input: SaveImageInput): Promise<SaveImageResult>;
  deleteImage(urlOrKey: string | null | undefined): Promise<void>;
}

let providerInstance: StorageProvider | null = null;

export function getStorageProvider(): StorageProvider {
  if (!providerInstance) {
    providerInstance = new LocalStorageProvider();
  }
  return providerInstance;
}
