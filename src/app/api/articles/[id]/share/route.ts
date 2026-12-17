import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { articleService } from "@/services/article.service";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || id.length > 64) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const clientIp = getClientIp(request);

  // Rate limit share increments per IP per article: max 10/hour
  const rateLimit = await checkRateLimit({
    key: `article-share:${clientIp}:${id}`,
    limit: 10,
    windowMs: 60 * 60 * 1000,
  });

  if (!rateLimit.allowed) {
    return NextResponse.json({ ok: true, counted: false }, { status: 200 });
  }

  const counted = await articleService.recordPublicShare(id);
  return NextResponse.json({ ok: true, counted }, { status: 200 });
}
