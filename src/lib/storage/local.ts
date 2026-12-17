import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import type { SaveImageInput, SaveImageResult, StorageProvider } from "./index";

const SAFE_FILENAME_REGEX = /^[a-f0-9-]{36}\.(jpg|png|webp)$/i;

export function getUploadDir(): string {
  const configured = process.env.UPLOAD_DIR || "./storage/uploads";
  return path.resolve(configured);
}

export function getMediaPublicUrlPrefix(): string {
  const prefix = process.env.MEDIA_PUBLIC_URL || "/media";
  return prefix.endsWith("/") ? prefix.slice(0, -1) : prefix;
}

export class LocalStorageProvider implements StorageProvider {
  private readonly uploadDir: string;
  private readonly publicUrlPrefix: string;

  constructor(uploadDir?: string, publicUrlPrefix?: string) {
    this.uploadDir = uploadDir ? path.resolve(uploadDir) : getUploadDir();
    this.publicUrlPrefix = publicUrlPrefix ?? getMediaPublicUrlPrefix();
  }

  async saveImage(input: SaveImageInput): Promise<SaveImageResult> {
    await fs.mkdir(this.uploadDir, { recursive: true });

    const filename = `${crypto.randomUUID()}.${input.extension}`;
    const fullPath = path.join(this.uploadDir, filename);

    // Ensure resolved path stays strictly inside uploadDir
    if (!fullPath.startsWith(this.uploadDir + path.sep)) {
      throw new Error("Invalid storage destination path.");
    }

    await fs.writeFile(fullPath, input.buffer, { flag: "wx" });

    return {
      key: filename,
      url: `${this.publicUrlPrefix}/${filename}`,
    };
  }

  async deleteImage(urlOrKey: string | null | undefined): Promise<void> {
    if (!urlOrKey) return;

    const basename = path.basename(urlOrKey);
    if (!SAFE_FILENAME_REGEX.test(basename)) {
      return;
    }

    const fullPath = path.join(this.uploadDir, basename);
    if (!fullPath.startsWith(this.uploadDir + path.sep)) {
      return;
    }

    try {
      await fs.unlink(fullPath);
    } catch (error) {
      const err = error as NodeJS.ErrnoException;
      if (err.code !== "ENOENT") {
        console.error(`Failed to delete local image ${basename}:`, err);
      }
    }
  }
}
