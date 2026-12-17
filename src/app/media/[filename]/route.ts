import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { getUploadDir } from "@/lib/storage/local";

export const runtime = "nodejs";

const SAFE_FILENAME_REGEX = /^[a-f0-9-]{36}\.(jpg|png|webp)$/i;

const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

/**
 * Local/fallback media handler serving uploaded files from UPLOAD_DIR (outside public/).
 * In production, Nginx serves `/media/` directly via `alias` before hitting Next.js.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;

  if (!SAFE_FILENAME_REGEX.test(filename)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const uploadDir = getUploadDir();
  const fullPath = path.join(uploadDir, filename);

  if (!fullPath.startsWith(uploadDir + path.sep)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const fileBuffer = await fs.readFile(fullPath);
    const ext = path.extname(filename).toLowerCase();
    const contentType = MIME_BY_EXT[ext] ?? "application/octet-stream";

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
