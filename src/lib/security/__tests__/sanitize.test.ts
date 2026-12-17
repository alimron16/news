import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  adBannerSchema,
  changeOwnPasswordSchema,
  MAX_IMAGE_SIZE_BYTES,
  publicSubmitArticleSchema,
  resetAdminPasswordSchema,
  sanitizeArticleHtml,
  siteSettingsSchema,
  validateImageFile,
} from "@/lib/security/sanitize";

describe("HTML XSS Sanitization", () => {
  it("strips script tags and inline event handlers", () => {
    const dirty =
      '<p>Berita penting</p><script>alert("xss")</script><img src=x onerror=alert(1)><a href="https://example.com" onclick="steal()">Link</a>';
    const clean = sanitizeArticleHtml(dirty);

    assert.equal(clean.includes("<script"), false);
    assert.equal(clean.includes("onerror"), false);
    assert.equal(clean.includes("onclick"), false);
    assert.equal(clean.includes("<p>Berita penting</p>"), true);
    assert.equal(clean.includes('href="https://example.com"'), true);
  });

  it("wraps plain text paragraphs cleanly", () => {
    const clean = sanitizeArticleHtml("Paragraf satu.\n\nParagraf dua.");
    assert.equal(clean, "<p>Paragraf satu.</p>\n<p>Paragraf dua.</p>");
  });
});

describe("Strict Image Magic-Bytes Validation", () => {
  it("accepts a valid PNG with matching extension, MIME, and magic bytes", async () => {
    const pngBytes = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    const file = new File([pngBytes], "cover.png", { type: "image/png" });
    const result = await validateImageFile(file);

    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.data.extension, "png");
      assert.equal(result.data.mimeType, "image/png");
    }
  });

  it("accepts a valid JPEG with matching magic bytes", async () => {
    const jpegBytes = new Uint8Array([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
    ]);
    const file = new File([jpegBytes], "photo.jpg", { type: "image/jpeg" });
    const result = await validateImageFile(file);

    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.data.extension, "jpg");
    }
  });

  it("rejects a spoofed text/PHP file renamed to .jpg", async () => {
    const fakeBytes = new TextEncoder().encode("<?php echo 'hacked'; ?>");
    const file = new File([fakeBytes], "shell.jpg", { type: "image/jpeg" });
    const result = await validateImageFile(file);

    assert.equal(result.ok, false);
  });

  it("rejects mismatched MIME header vs magic bytes (PNG bytes declared as JPEG)", async () => {
    const pngBytes = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    const file = new File([pngBytes], "mismatch.jpg", { type: "image/jpeg" });
    const result = await validateImageFile(file);

    assert.equal(result.ok, false);
  });

  it("rejects images larger than 2 MB", async () => {
    const oversized = new Uint8Array(MAX_IMAGE_SIZE_BYTES + 1);
    oversized[0] = 0xff;
    oversized[1] = 0xd8;
    oversized[2] = 0xff;
    const file = new File([oversized], "huge.jpg", { type: "image/jpeg" });
    const result = await validateImageFile(file);

    assert.equal(result.ok, false);
  });
});

describe("Public Submission Schema", () => {
  it("strips unknown fields such as status=PUBLISHED and placement=HERO_MAIN and allows optional email", () => {
    const parsed = publicSubmitArticleSchema.safeParse({
      title: "Judul Berita Publik yang Valid",
      content:
        "Ini adalah konten berita publik yang cukup panjang untuk lolos validasi minimal lima puluh karakter.",
      senderName: "Budi Santoso",
      senderEmail: "",
      senderSocialPlatform: "INSTAGRAM",
      senderSocialHandle: "@budi.santoso",
      status: "PUBLISHED",
      placement: "HERO_MAIN",
    });

    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal("status" in parsed.data, false);
      assert.equal("placement" in parsed.data, false);
      assert.equal(parsed.data.category, "UMUM");
      assert.equal(parsed.data.senderEmail, null);
      assert.equal(parsed.data.senderSocialPlatform, "INSTAGRAM");
      assert.equal(parsed.data.senderSocialHandle, "budi.santoso");
    }
  });
});

describe("Site Settings Schema (Running Text)", () => {
  it("accepts valid hex colors and speed, and rejects invalid CSS values", () => {
    const valid = siteSettingsSchema.safeParse({
      tickerEnabled: true,
      tickerMode: "CUSTOM",
      tickerText: "BREAKING: Pengumuman resmi redaksi",
      tickerBgColor: "#121212",
      tickerTextColor: "#B8F227",
      tickerSpeedSec: 24,
    });
    assert.equal(valid.success, true);

    const invalidColor = siteSettingsSchema.safeParse({
      tickerEnabled: true,
      tickerMode: "AUTO",
      tickerBgColor: "red; background-image: url(evil)",
      tickerTextColor: "#B8F227",
      tickerSpeedSec: 24,
    });
    assert.equal(invalidColor.success, false);
  });
});

describe("Ad Banner Schema", () => {
  it("accepts valid http/https targetUrl and rejects javascript: URLs", () => {
    const valid = adBannerSchema.safeParse({
      slot: "HERO_AD_1",
      isActive: true,
      type: "IMAGE",
      title: "Sponsor Kopi",
      targetUrl: "https://example.com/promo",
    });
    assert.equal(valid.success, true);

    const invalidUrl = adBannerSchema.safeParse({
      slot: "HERO_AD_1",
      isActive: true,
      type: "IMAGE",
      title: "Sponsor Jahat",
      targetUrl: "javascript:alert(1)",
    });
    assert.equal(invalidUrl.success, false);
  });
});

describe("Admin Password Schemas", () => {
  it("validates changeOwnPasswordSchema (confirm match & different from current)", () => {
    const ok = changeOwnPasswordSchema.safeParse({
      currentPassword: "OldPassword123!",
      newPassword: "NewPassword456!",
      confirmPassword: "NewPassword456!",
    });
    assert.equal(ok.success, true);

    const mismatch = changeOwnPasswordSchema.safeParse({
      currentPassword: "OldPassword123!",
      newPassword: "NewPassword456!",
      confirmPassword: "WrongPassword789!",
    });
    assert.equal(mismatch.success, false);

    const sameAsOld = changeOwnPasswordSchema.safeParse({
      currentPassword: "SamePassword123!",
      newPassword: "SamePassword123!",
      confirmPassword: "SamePassword123!",
    });
    assert.equal(sameAsOld.success, false);
  });

  it("validates resetAdminPasswordSchema minimum length", () => {
    assert.equal(
      resetAdminPasswordSchema.safeParse({
        adminId: "admin_1",
        newPassword: "short",
      }).success,
      false
    );
    assert.equal(
      resetAdminPasswordSchema.safeParse({
        adminId: "admin_1",
        newPassword: "StrongResetPassword1!",
      }).success,
      true
    );
  });
});
