import DOMPurify from "isomorphic-dompurify";
import { z } from "zod";
import { normalizeYouTubeUrl } from "@/lib/security/youtube";
import { normalizeSocialHandle } from "@/lib/social";

export const MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export interface ValidatedImage {
  buffer: Buffer;
  extension: "jpg" | "png" | "webp";
  mimeType: "image/jpeg" | "image/png" | "image/webp";
}

/**
 * Inspects file magic bytes (file signature) to determine true image type.
 */
function detectImageFromMagicBytes(
  buffer: Buffer
): { extension: "jpg" | "png" | "webp"; mimeType: "image/jpeg" | "image/png" | "image/webp" } | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { extension: "jpg", mimeType: "image/jpeg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { extension: "png", mimeType: "image/png" };
  }

  // WEBP: "RIFF" .... "WEBP"
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return { extension: "webp", mimeType: "image/webp" };
  }

  return null;
}

/**
 * Strict defense-in-depth image validation:
 * 1. File size <= 2 MB
 * 2. Allowed file extension (.jpg, .jpeg, .png, .webp)
 * 3. Allowed declared MIME type
 * 4. Magic-byte signature check matching declared MIME type
 */
export async function validateImageFile(
  file: File
): Promise<{ ok: true; data: ValidatedImage } | { ok: false; error: string }> {
  if (file.size === 0) {
    return { ok: false, error: "File gambar kosong." };
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return {
      ok: false,
      error: "Ukuran gambar maksimal 2 MB.",
    };
  }

  const lowerName = file.name.toLowerCase();
  const dotIdx = lowerName.lastIndexOf(".");
  const ext = dotIdx >= 0 ? lowerName.slice(dotIdx) : "";
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return {
      ok: false,
      error: "Ekstensi file tidak diizinkan. Gunakan JPG, PNG, atau WEBP.",
    };
  }

  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return {
      ok: false,
      error: "Tipe MIME gambar tidak valid. Gunakan JPEG, PNG, atau WEBP.",
    };
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const detected = detectImageFromMagicBytes(buffer);

  if (!detected) {
    return {
      ok: false,
      error: "Isi file tidak cocok dengan format gambar valid (magic-bytes ditolak).",
    };
  }

  if (detected.mimeType !== file.type) {
    return {
      ok: false,
      error: "Format asli gambar tidak sesuai dengan header tipe file.",
    };
  }

  return {
    ok: true,
    data: {
      buffer,
      extension: detected.extension,
      mimeType: detected.mimeType,
    },
  };
}

/**
 * Sanitizes article HTML/rich-text content against XSS attacks.
 * Plain text paragraphs separated by blank lines are preserved cleanly.
 */
export function sanitizeArticleHtml(dirty: string): string {
  const trimmed = dirty.trim();
  const hasHtmlTags = /<[a-z][\s\S]*>/i.test(trimmed);

  const rawHtml = hasHtmlTags
    ? trimmed
    : trimmed
        .split(/\n{2,}/)
        .map((paragraph) => `<p>${paragraph.replace(/\n/g, "<br />")}</p>`)
        .join("\n");

  return DOMPurify.sanitize(rawHtml, {
    ALLOWED_TAGS: [
      "p",
      "br",
      "strong",
      "b",
      "em",
      "i",
      "u",
      "h2",
      "h3",
      "h4",
      "ul",
      "ol",
      "li",
      "blockquote",
      "a",
    ],
    ALLOWED_ATTR: ["href", "target", "rel"],
    ALLOW_DATA_ATTR: false,
    FORBID_TAGS: ["script", "style", "iframe", "object", "embed", "form", "input"],
    FORBID_ATTR: ["onerror", "onload", "onclick", "style"],
  });
}

// =============================================================================
// Zod Validation Schemas
// =============================================================================

export const articleCategorySchema = z.enum([
  "UMUM",
  "POLITIK",
  "OLAHRAGA",
  "TEKNOLOGI",
  "BUDAYA",
  "SAINS",
]);

export const articlePlacementSchema = z.enum([
  "HERO_MAIN",
  "HERO_SIDE",
  "FEED",
]);

export const optionalYouTubeUrlSchema = z
  .string()
  .trim()
  .max(300, "URL YouTube terlalu panjang.")
  .optional()
  .transform((v) => (v && v.length > 0 ? v : undefined))
  .refine((v) => !v || normalizeYouTubeUrl(v) !== null, {
    message:
      "Link YouTube tidak valid. Gunakan URL youtube.com/watch?v=... atau youtu.be/...",
  })
  .transform((v) => (v ? normalizeYouTubeUrl(v) : null));

export const socialPlatformSchema = z.enum([
  "INSTAGRAM",
  "TIKTOK",
  "X",
  "FACEBOOK",
  "YOUTUBE",
  "LINKEDIN",
  "THREADS",
]);

export const optionalEmailSchema = z
  .string()
  .trim()
  .max(150, "Email terlalu panjang.")
  .optional()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine(
    (v) => !v || z.string().email().safeParse(v).success,
    "Format email pengirim tidak valid."
  );

export const optionalSocialPlatformSchema = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine(
    (v) => !v || socialPlatformSchema.safeParse(v).success,
    "Platform sosial media tidak valid."
  );

export const optionalSocialHandleSchema = z
  .string()
  .trim()
  .max(150, "Username sosial media terlalu panjang.")
  .optional()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine(
    (v) => !v || normalizeSocialHandle(v) !== null,
    "Username sosial media tidak valid (gunakan huruf, angka, titik, atau underscore)."
  )
  .transform((v) => (v ? normalizeSocialHandle(v) : null));

export const publicSubmitArticleSchema = z.object({
  title: z
    .string()
    .trim()
    .min(10, "Judul minimal 10 karakter.")
    .max(200, "Judul maksimal 200 karakter."),
  content: z
    .string()
    .trim()
    .min(50, "Isi berita minimal 50 karakter.")
    .max(50000, "Isi berita maksimal 50.000 karakter."),
  category: articleCategorySchema.optional().default("UMUM"),
  youtubeUrl: optionalYouTubeUrlSchema,
  senderName: z
    .string()
    .trim()
    .min(2, "Nama pengirim minimal 2 karakter.")
    .max(100, "Nama pengirim maksimal 100 karakter."),
  senderEmail: optionalEmailSchema,
  senderPhone: z
    .string()
    .trim()
    .max(30, "Nomor telepon terlalu panjang.")
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  senderSocialPlatform: optionalSocialPlatformSchema,
  senderSocialHandle: optionalSocialHandleSchema,
  turnstileToken: z.string().optional(),
});

export const adminCreateArticleSchema = z.object({
  title: z
    .string()
    .trim()
    .min(10, "Judul minimal 10 karakter.")
    .max(200, "Judul maksimal 200 karakter."),
  content: z
    .string()
    .trim()
    .min(50, "Isi berita minimal 50 karakter.")
    .max(50000, "Isi berita maksimal 50.000 karakter."),
  category: articleCategorySchema.optional().default("UMUM"),
  placement: articlePlacementSchema.optional().default("FEED"),
  youtubeUrl: optionalYouTubeUrlSchema,
  senderName: z
    .string()
    .trim()
    .min(2, "Nama penulis minimal 2 karakter.")
    .max(100)
    .optional(),
  senderEmail: optionalEmailSchema,
  senderPhone: z
    .string()
    .trim()
    .max(30)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  senderSocialPlatform: optionalSocialPlatformSchema,
  senderSocialHandle: optionalSocialHandleSchema,
  publishImmediately: z.boolean().optional().default(false),
});

export const adminUpdateArticleSchema = z.object({
  id: z.string().min(1, "ID artikel wajib diisi."),
  title: z
    .string()
    .trim()
    .min(10, "Judul minimal 10 karakter.")
    .max(200, "Judul maksimal 200 karakter."),
  content: z
    .string()
    .trim()
    .min(50, "Isi berita minimal 50 karakter.")
    .max(50000, "Isi berita maksimal 50.000 karakter."),
  category: articleCategorySchema.optional().default("UMUM"),
  placement: articlePlacementSchema.optional().default("FEED"),
  youtubeUrl: optionalYouTubeUrlSchema,
  senderName: z.string().trim().min(2).max(100),
  senderEmail: optionalEmailSchema,
  senderPhone: z
    .string()
    .trim()
    .max(30)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  senderSocialPlatform: optionalSocialPlatformSchema,
  senderSocialHandle: optionalSocialHandleSchema,
});

export const publishArticleSchema = z.object({
  id: z.string().min(1, "ID artikel wajib diisi."),
  category: articleCategorySchema.optional(),
  placement: articlePlacementSchema.optional().default("FEED"),
});

export const updateArticleSlotSchema = z.object({
  id: z.string().min(1, "ID artikel wajib diisi."),
  category: articleCategorySchema,
  placement: articlePlacementSchema,
});

export const rejectArticleSchema = z.object({
  id: z.string().min(1, "ID artikel wajib diisi."),
  rejectNote: z
    .string()
    .trim()
    .min(5, "Catatan penolakan minimal 5 karakter.")
    .max(1000, "Catatan penolakan maksimal 1000 karakter."),
});

export const createAdminSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 karakter.")
    .max(100, "Nama maksimal 100 karakter."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Format email tidak valid.")
    .max(150),
  password: z
    .string()
    .min(8, "Password minimal 8 karakter.")
    .max(100, "Password maksimal 100 karakter."),
  role: z.enum(["SUPER_ADMIN", "EDITOR", "STAFF"]),
});

export const updateAdminRoleSchema = z.object({
  adminId: z.string().min(1),
  role: z.enum(["SUPER_ADMIN", "EDITOR", "STAFF"]),
});

export const toggleAdminActiveSchema = z.object({
  adminId: z.string().min(1),
  isActive: z.boolean(),
});

export const changeOwnPasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Password saat ini wajib diisi."),
    newPassword: z
      .string()
      .min(8, "Password baru minimal 8 karakter.")
      .max(100, "Password baru maksimal 100 karakter."),
    confirmPassword: z.string().min(1, "Konfirmasi password wajib diisi."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Konfirmasi password baru tidak cocok.",
    path: ["confirmPassword"],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "Password baru tidak boleh sama dengan password saat ini.",
    path: ["newPassword"],
  });

export const resetAdminPasswordSchema = z.object({
  adminId: z.string().min(1, "ID admin wajib diisi."),
  newPassword: z
    .string()
    .min(8, "Password baru minimal 8 karakter.")
    .max(100, "Password baru maksimal 100 karakter."),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Email tidak valid."),
  password: z.string().min(1, "Password wajib diisi."),
});

const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

export const siteSettingsSchema = z.object({
  tickerEnabled: z.boolean(),
  tickerMode: z.enum(["AUTO", "CUSTOM"]),
  tickerText: z
    .string()
    .trim()
    .max(600, "Teks running text maksimal 600 karakter.")
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  tickerBgColor: z
    .string()
    .trim()
    .regex(HEX_COLOR_REGEX, "Warna background harus format hex (#RRGGBB)."),
  tickerTextColor: z
    .string()
    .trim()
    .regex(HEX_COLOR_REGEX, "Warna teks harus format hex (#RRGGBB)."),
  tickerSpeedSec: z.coerce
    .number()
    .int()
    .min(10, "Kecepatan minimal 10 detik.")
    .max(90, "Kecepatan maksimal 90 detik."),
});

export const adBannerSchema = z.object({
  slot: z.enum(["HERO_AD_1", "HERO_AD_2"]),
  isActive: z.boolean(),
  type: z.enum(["IMAGE", "SCRIPT"]),
  title: z
    .string()
    .trim()
    .min(2, "Nama kampanye/judul iklan minimal 2 karakter.")
    .max(120, "Judul iklan maksimal 120 karakter."),
  targetUrl: z
    .string()
    .trim()
    .max(500, "URL tujuan terlalu panjang.")
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine(
      (v) => {
        if (!v) return true;
        try {
          const parsed = new URL(v);
          return parsed.protocol === "https:" || parsed.protocol === "http:";
        } catch {
          return false;
        }
      },
      { message: "URL tujuan iklan harus diawali http:// atau https://." }
    ),
  scriptCode: z
    .string()
    .max(20000, "Kode script iklan maksimal 20.000 karakter.")
    .optional()
    .transform((v) => (v && v.trim().length > 0 ? v.trim() : null)),
});
