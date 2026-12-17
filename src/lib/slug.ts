import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";

export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80)
    .replace(/^-|-$/g, "");

  return base || `berita-${Date.now()}`;
}

export async function generateUniqueSlug(
  title: string,
  excludeArticleId?: string
): Promise<string> {
  const baseSlug = slugify(title);

  const existing = await prisma.article.findUnique({
    where: { slug: baseSlug },
    select: { id: true },
  });

  if (!existing || existing.id === excludeArticleId) {
    return baseSlug;
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    const suffix = crypto.randomBytes(3).toString("hex");
    const candidate = `${baseSlug}-${suffix}`;
    const conflict = await prisma.article.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!conflict) {
      return candidate;
    }
  }

  return `${baseSlug}-${Date.now()}`;
}
