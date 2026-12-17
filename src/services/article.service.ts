import {
  ArticleCategory,
  ArticlePlacement,
  ArticleStatus,
  SocialPlatform,
} from "@prisma/client";
import { logAudit } from "@/lib/audit";
import { hasPermission, type AuthenticatedAdmin } from "@/lib/authorization";
import {
  adminCreateArticleSchema,
  adminUpdateArticleSchema,
  publicSubmitArticleSchema,
  publishArticleSchema,
  rejectArticleSchema,
  sanitizeArticleHtml,
  updateArticleSlotSchema,
  validateImageFile,
} from "@/lib/security/sanitize";
import { generateUniqueSlug } from "@/lib/slug";
import { getStorageProvider } from "@/lib/storage";
import { articleRepository } from "@/repositories/article.repository";
import { NotFoundError, ValidationError } from "@/services/errors";

async function storeOptionalCoverImage(
  file: File | null | undefined
): Promise<string | null> {
  if (!file || file.size === 0) return null;

  const validated = await validateImageFile(file);
  if (!validated.ok) {
    throw new ValidationError(validated.error);
  }

  const saved = await getStorageProvider().saveImage(validated.data);
  return saved.url;
}

function sanitizeOrThrow(rawContent: string): string {
  const sanitized = sanitizeArticleHtml(rawContent);
  if (!sanitized.trim()) {
    throw new ValidationError("Isi berita tidak valid setelah sanitasi.");
  }
  return sanitized;
}

export const articleService = {
  /**
   * Public submission use-case.
   * Always forces `status: PENDING` and `placement: FEED` regardless of caller input.
   */
  async submitPublicArticle(input: {
    title: string;
    content: string;
    category?: string;
    youtubeUrl?: string;
    senderName: string;
    senderEmail?: string;
    senderPhone?: string;
    senderSocialPlatform?: string;
    senderSocialHandle?: string;
    turnstileToken?: string;
    coverImageFile?: File | null;
  }) {
    const parsed = publicSubmitArticleSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError(
        "Validasi data gagal.",
        parsed.error.flatten().fieldErrors
      );
    }

    const sanitizedContent = sanitizeOrThrow(parsed.data.content);
    const savedImageUrl = await storeOptionalCoverImage(input.coverImageFile);

    try {
      const slug = await generateUniqueSlug(parsed.data.title);
      return await articleRepository.create({
        title: parsed.data.title,
        slug,
        content: sanitizedContent,
        coverImage: savedImageUrl,
        youtubeUrl: parsed.data.youtubeUrl,
        category: parsed.data.category as ArticleCategory,
        senderName: parsed.data.senderName,
        senderEmail: parsed.data.senderEmail ?? null,
        senderPhone: parsed.data.senderPhone ?? null,
        senderSocialPlatform:
          parsed.data.senderSocialHandle && parsed.data.senderSocialPlatform
            ? (parsed.data.senderSocialPlatform as SocialPlatform)
            : null,
        senderSocialHandle:
          parsed.data.senderSocialPlatform && parsed.data.senderSocialHandle
            ? parsed.data.senderSocialHandle
            : null,
        // HARD-FORCED server-side: public submissions are ALWAYS PENDING & FEED
        status: ArticleStatus.PENDING,
        placement: ArticlePlacement.FEED,
        rejectNote: null,
        publishedAt: null,
        reviewedById: null,
      });
    } catch (error) {
      await getStorageProvider().deleteImage(savedImageUrl);
      throw error;
    }
  },

  async createManualArticle(
    actor: AuthenticatedAdmin,
    input: {
      title: string;
      content: string;
      category?: string;
      placement?: string;
      youtubeUrl?: string;
      senderName?: string;
      senderEmail?: string;
      senderPhone?: string;
      senderSocialPlatform?: string;
      senderSocialHandle?: string;
      publishImmediately?: boolean;
      coverImageFile?: File | null;
    }
  ) {
    const parsed = adminCreateArticleSchema.safeParse({
      title: input.title,
      content: input.content,
      category: input.category || "UMUM",
      placement: input.placement || "FEED",
      youtubeUrl: input.youtubeUrl,
      senderName: input.senderName || actor.name,
      senderEmail: input.senderEmail || "",
      senderPhone: input.senderPhone,
      senderSocialPlatform: input.senderSocialPlatform,
      senderSocialHandle: input.senderSocialHandle,
      publishImmediately: Boolean(input.publishImmediately),
    });

    if (!parsed.success) {
      const firstError =
        Object.values(parsed.error.flatten().fieldErrors).flat()[0] ??
        "Data artikel tidak valid.";
      throw new ValidationError(
        firstError,
        parsed.error.flatten().fieldErrors
      );
    }

    const sanitizedContent = sanitizeOrThrow(parsed.data.content);
    const savedImageUrl = await storeOptionalCoverImage(input.coverImageFile);

    const canPublish =
      parsed.data.publishImmediately &&
      hasPermission(actor.role, "article:publish");
    const status = canPublish ? ArticleStatus.PUBLISHED : ArticleStatus.PENDING;
    const placement = canPublish
      ? (parsed.data.placement as ArticlePlacement)
      : ArticlePlacement.FEED;

    try {
      const slug = await generateUniqueSlug(parsed.data.title);
      const article = await articleRepository.create({
        title: parsed.data.title,
        slug,
        content: sanitizedContent,
        coverImage: savedImageUrl,
        youtubeUrl: parsed.data.youtubeUrl,
        category: parsed.data.category as ArticleCategory,
        placement,
        senderName: parsed.data.senderName ?? actor.name,
        senderEmail: parsed.data.senderEmail ?? null,
        senderPhone: parsed.data.senderPhone ?? null,
        senderSocialPlatform:
          parsed.data.senderSocialHandle && parsed.data.senderSocialPlatform
            ? (parsed.data.senderSocialPlatform as SocialPlatform)
            : null,
        senderSocialHandle:
          parsed.data.senderSocialPlatform && parsed.data.senderSocialHandle
            ? parsed.data.senderSocialHandle
            : null,
        status,
        publishedAt: canPublish ? new Date() : null,
        reviewedById: canPublish ? actor.id : null,
      });

      if (canPublish && placement === ArticlePlacement.HERO_MAIN) {
        await articleRepository.demoteOtherHeroMain(article.id);
      }

      await logAudit({
        adminId: actor.id,
        action: "ARTICLE_CREATE_MANUAL",
        targetType: "ARTICLE",
        targetId: article.id,
        metadata: {
          title: article.title,
          status: article.status,
          category: article.category,
          placement: article.placement,
        },
      });

      return { article, published: canPublish };
    } catch (error) {
      await getStorageProvider().deleteImage(savedImageUrl);
      throw error;
    }
  },

  async publishArticle(
    actor: AuthenticatedAdmin,
    input: {
      id: string;
      category?: ArticleCategory;
      placement?: ArticlePlacement;
    }
  ) {
    const parsed = publishArticleSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError("Parameter publikasi tidak valid.");
    }

    const existing = await articleRepository.findById(parsed.data.id);
    if (!existing) {
      throw new NotFoundError("Artikel tidak ditemukan.");
    }

    const nextCategory = (parsed.data.category ??
      existing.category) as ArticleCategory;
    const nextPlacement = parsed.data.placement as ArticlePlacement;

    if (nextPlacement === ArticlePlacement.HERO_MAIN) {
      await articleRepository.demoteOtherHeroMain(existing.id);
    }

    const updated = await articleRepository.update(existing.id, {
      status: ArticleStatus.PUBLISHED,
      category: nextCategory,
      placement: nextPlacement,
      publishedAt: existing.publishedAt ?? new Date(),
      rejectNote: null,
      reviewedById: actor.id,
    });

    await logAudit({
      adminId: actor.id,
      action: "ARTICLE_PUBLISH",
      targetType: "ARTICLE",
      targetId: updated.id,
      metadata: {
        title: updated.title,
        previousStatus: existing.status,
        newStatus: ArticleStatus.PUBLISHED,
        category: nextCategory,
        placement: nextPlacement,
      },
    });

    return updated;
  },

  async updateArticleSlot(
    actor: AuthenticatedAdmin,
    input: {
      id: string;
      category: ArticleCategory;
      placement: ArticlePlacement;
    }
  ) {
    const parsed = updateArticleSlotSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError("Kategori atau penempatan card tidak valid.");
    }

    const existing = await articleRepository.findById(parsed.data.id);
    if (!existing) {
      throw new NotFoundError("Artikel tidak ditemukan.");
    }

    if (parsed.data.placement === ArticlePlacement.HERO_MAIN) {
      await articleRepository.demoteOtherHeroMain(existing.id);
    }

    const updated = await articleRepository.update(existing.id, {
      category: parsed.data.category as ArticleCategory,
      placement: parsed.data.placement as ArticlePlacement,
    });

    await logAudit({
      adminId: actor.id,
      action: "ARTICLE_EDIT",
      targetType: "ARTICLE",
      targetId: updated.id,
      metadata: {
        title: existing.title,
        previousCategory: existing.category,
        newCategory: updated.category,
        previousPlacement: existing.placement,
        newPlacement: updated.placement,
      },
    });

    return updated;
  },

  async rejectArticle(
    actor: AuthenticatedAdmin,
    input: { id: string; rejectNote: string }
  ) {
    const parsed = rejectArticleSchema.safeParse(input);
    if (!parsed.success) {
      const firstError =
        Object.values(parsed.error.flatten().fieldErrors).flat()[0] ??
        "Input penolakan tidak valid.";
      throw new ValidationError(firstError);
    }

    const existing = await articleRepository.findById(parsed.data.id);
    if (!existing) {
      throw new NotFoundError("Artikel tidak ditemukan.");
    }

    const updated = await articleRepository.update(existing.id, {
      status: ArticleStatus.REJECTED,
      placement: ArticlePlacement.FEED,
      rejectNote: parsed.data.rejectNote,
      publishedAt: null,
      reviewedById: actor.id,
    });

    await logAudit({
      adminId: actor.id,
      action: "ARTICLE_REJECT",
      targetType: "ARTICLE",
      targetId: existing.id,
      metadata: {
        title: existing.title,
        previousStatus: existing.status,
        rejectNote: parsed.data.rejectNote,
      },
    });

    return updated;
  },

  async updateArticle(
    actor: AuthenticatedAdmin,
    input: {
      id: string;
      title: string;
      content: string;
      category?: string;
      placement?: string;
      youtubeUrl?: string;
      senderName: string;
      senderEmail?: string;
      senderPhone?: string;
      senderSocialPlatform?: string;
      senderSocialHandle?: string;
      coverImageFile?: File | null;
      removeCoverImage?: boolean;
    }
  ) {
    const parsed = adminUpdateArticleSchema.safeParse({
      ...input,
      category: input.category || "UMUM",
      placement: input.placement || "FEED",
    });
    if (!parsed.success) {
      const firstError =
        Object.values(parsed.error.flatten().fieldErrors).flat()[0] ??
        "Data artikel tidak valid.";
      throw new ValidationError(firstError);
    }

    const existing = await articleRepository.findById(parsed.data.id);
    if (!existing) {
      throw new NotFoundError("Artikel tidak ditemukan.");
    }

    const sanitizedContent = sanitizeOrThrow(parsed.data.content);
    const newCoverImageUrl = await storeOptionalCoverImage(
      input.coverImageFile
    );
    const removeCoverImage = Boolean(input.removeCoverImage);

    const nextSlug =
      existing.title !== parsed.data.title
        ? await generateUniqueSlug(parsed.data.title, existing.id)
        : existing.slug;

    const nextPlacement = parsed.data.placement as ArticlePlacement;

    try {
      if (
        existing.status === ArticleStatus.PUBLISHED &&
        nextPlacement === ArticlePlacement.HERO_MAIN
      ) {
        await articleRepository.demoteOtherHeroMain(existing.id);
      }

      const updated = await articleRepository.update(existing.id, {
        title: parsed.data.title,
        slug: nextSlug,
        content: sanitizedContent,
        youtubeUrl: parsed.data.youtubeUrl,
        category: parsed.data.category as ArticleCategory,
        placement: nextPlacement,
        senderName: parsed.data.senderName,
        senderEmail: parsed.data.senderEmail ?? null,
        senderPhone: parsed.data.senderPhone,
        senderSocialPlatform:
          parsed.data.senderSocialHandle && parsed.data.senderSocialPlatform
            ? (parsed.data.senderSocialPlatform as SocialPlatform)
            : null,
        senderSocialHandle:
          parsed.data.senderSocialPlatform && parsed.data.senderSocialHandle
            ? parsed.data.senderSocialHandle
            : null,
        ...(newCoverImageUrl
          ? { coverImage: newCoverImageUrl }
          : removeCoverImage
            ? { coverImage: null }
            : {}),
      });

      if ((newCoverImageUrl || removeCoverImage) && existing.coverImage) {
        await getStorageProvider().deleteImage(existing.coverImage);
      }

      await logAudit({
        adminId: actor.id,
        action: "ARTICLE_EDIT",
        targetType: "ARTICLE",
        targetId: updated.id,
        metadata: {
          previousTitle: existing.title,
          newTitle: updated.title,
          previousSlug: existing.slug,
          newSlug: updated.slug,
          category: updated.category,
          placement: updated.placement,
          coverImageUpdated: Boolean(newCoverImageUrl || removeCoverImage),
        },
      });

      return {
        id: updated.id,
        slug: updated.slug,
        previousSlug: existing.slug,
      };
    } catch (error) {
      await getStorageProvider().deleteImage(newCoverImageUrl);
      throw error;
    }
  },

  async deleteArticle(actor: AuthenticatedAdmin, articleId: string) {
    const existing = await articleRepository.findById(articleId);
    if (!existing) {
      throw new NotFoundError("Artikel tidak ditemukan.");
    }

    await articleRepository.delete(existing.id);

    if (existing.coverImage) {
      await getStorageProvider().deleteImage(existing.coverImage);
    }

    await logAudit({
      adminId: actor.id,
      action: "ARTICLE_DELETE",
      targetType: "ARTICLE",
      targetId: existing.id,
      metadata: {
        title: existing.title,
        slug: existing.slug,
        status: existing.status,
      },
    });

    return { id: existing.id, slug: existing.slug };
  },

  async recordPublicView(articleId: string): Promise<boolean> {
    if (!articleId || articleId.length > 64) return false;
    return articleRepository.incrementViewCount(articleId);
  },

  async recordPublicShare(articleId: string): Promise<boolean> {
    if (!articleId || articleId.length > 64) return false;
    return articleRepository.incrementShareCount(articleId);
  },
};
