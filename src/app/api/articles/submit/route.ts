import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { verifyTurnstileToken } from "@/lib/security/turnstile";
import { articleService } from "@/services/article.service";
import { AppError } from "@/services/errors";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const clientIp = getClientIp(request);

  // 1. Rate limiting per IP: max 5 submissions per hour
  const rateLimit = await checkRateLimit({
    key: `public-article-submit:${clientIp}`,
    limit: 5,
    windowMs: 60 * 60 * 1000,
  });

  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error:
          "Terlalu banyak kiriman dari IP Anda. Silakan coba lagi nanti (maks. 5 kiriman/jam).",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateLimit.retryAfterSeconds),
          "X-RateLimit-Limit": String(rateLimit.limit),
          "X-RateLimit-Remaining": "0",
        },
      }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Format request harus multipart/form-data." },
      { status: 400 }
    );
  }

  // 2. Verify Cloudflare Turnstile (active when TURNSTILE_SECRET_KEY is configured)
  const turnstileToken = String(
    formData.get("turnstileToken") ??
      formData.get("cf-turnstile-response") ??
      ""
  );
  const turnstileResult = await verifyTurnstileToken(turnstileToken, clientIp);
  if (!turnstileResult.success) {
    return NextResponse.json(
      {
        error:
          "Verifikasi anti-bot (Turnstile) gagal. Silakan muat ulang dan coba lagi.",
        codes: turnstileResult.errorCodes,
      },
      { status: 400 }
    );
  }

  // 3. Delegate domain validation, sanitization, storage, and persistence to ArticleService
  const coverImageEntry = formData.get("coverImage");
  const coverImageFile = coverImageEntry instanceof File ? coverImageEntry : null;

  const isAnonymous = formData.get("isAnonymous") === "true";

  try {
    const article = await articleService.submitPublicArticle({
      title: String(formData.get("title") ?? ""),
      content: String(formData.get("content") ?? ""),
      category: String(formData.get("category") ?? "UMUM"),
      youtubeUrl: String(formData.get("youtubeUrl") ?? ""),
      senderName: isAnonymous
        ? "Anonim"
        : String(formData.get("senderName") ?? ""),
      senderEmail: String(formData.get("senderEmail") ?? ""),
      senderPhone: String(formData.get("senderPhone") ?? ""),
      senderSocialPlatform: String(formData.get("senderSocialPlatform") ?? ""),
      senderSocialHandle: String(formData.get("senderSocialHandle") ?? ""),
      turnstileToken,
      coverImageFile,
    });

    revalidatePath("/admin");

    return NextResponse.json(
      {
        message:
          "Berita berhasil dikirim dan sedang menunggu moderasi tim redaksi.",
        article,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json(
        {
          error: error.message,
          ...(error.fieldErrors ? { fieldErrors: error.fieldErrors } : {}),
        },
        { status: error.statusCode }
      );
    }

    console.error("Failed to persist public article submission:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyimpan kiriman berita." },
      { status: 500 }
    );
  }
}
