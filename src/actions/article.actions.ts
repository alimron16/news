"use server";

import type {
  ArticleCategory,
  ArticlePlacement,
  ArticleStatus,
} from "@prisma/client";
import { revalidatePath } from "next/cache";
import { AuthorizationError, requirePermission } from "@/lib/authorization";
import { articleService } from "@/services/article.service";
import { AppError } from "@/services/errors";

export interface ActionResult<T = undefined> {
  ok: boolean;
  message?: string;
  error?: string;
  data?: T;
}

function handleActionError(error: unknown): ActionResult<never> {
  if (error instanceof AuthorizationError || error instanceof AppError) {
    return { ok: false, error: error.message };
  }
  console.error("Article action error:", error);
  return { ok: false, error: "Terjadi kesalahan pada server." };
}

export async function publishArticleAction(input: {
  id: string;
  category?: ArticleCategory;
  placement?: ArticlePlacement;
}): Promise<ActionResult<{ slug: string }>> {
  try {
    const admin = await requirePermission("article:publish");
    const updated = await articleService.publishArticle(admin, input);

    revalidatePath("/");
    revalidatePath(`/berita/${updated.slug}`);
    revalidatePath("/admin");

    return {
      ok: true,
      message: "Artikel berhasil dipublikasikan ke slot yang dipilih.",
      data: { slug: updated.slug },
    };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function updateArticleSlotAction(input: {
  id: string;
  category: ArticleCategory;
  placement: ArticlePlacement;
}): Promise<ActionResult> {
  try {
    const admin = await requirePermission("article:edit");
    const updated = await articleService.updateArticleSlot(admin, input);

    revalidatePath("/");
    revalidatePath(`/berita/${updated.slug}`);
    revalidatePath("/admin");

    return {
      ok: true,
      message: "Kategori & posisi card berhasil diperbarui.",
    };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function rejectArticleAction(input: {
  id: string;
  rejectNote: string;
}): Promise<ActionResult> {
  try {
    const admin = await requirePermission("article:reject");
    const updated = await articleService.rejectArticle(admin, input);

    revalidatePath("/");
    revalidatePath(`/berita/${updated.slug}`);
    revalidatePath("/admin");

    return { ok: true, message: "Artikel berhasil ditolak." };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function updateArticleAction(
  formData: FormData
): Promise<ActionResult<{ id: string; slug: string }>> {
  try {
    const admin = await requirePermission("article:edit");
    const coverImageEntry = formData.get("coverImage");

    const updated = await articleService.updateArticle(admin, {
      id: String(formData.get("id") ?? ""),
      title: String(formData.get("title") ?? ""),
      content: String(formData.get("content") ?? ""),
      category: String(formData.get("category") ?? "UMUM"),
      placement: String(formData.get("placement") ?? "FEED"),
      youtubeUrl: String(formData.get("youtubeUrl") ?? ""),
      senderName: String(formData.get("senderName") ?? ""),
      senderEmail: String(formData.get("senderEmail") ?? ""),
      senderPhone: String(formData.get("senderPhone") ?? ""),
      senderSocialPlatform: String(formData.get("senderSocialPlatform") ?? ""),
      senderSocialHandle: String(formData.get("senderSocialHandle") ?? ""),
      coverImageFile: coverImageEntry instanceof File ? coverImageEntry : null,
      removeCoverImage: formData.get("removeCoverImage") === "true",
    });

    revalidatePath("/");
    revalidatePath(`/berita/${updated.previousSlug}`);
    if (updated.slug !== updated.previousSlug) {
      revalidatePath(`/berita/${updated.slug}`);
    }
    revalidatePath("/admin");

    return {
      ok: true,
      message: "Artikel berhasil diperbarui.",
      data: { id: updated.id, slug: updated.slug },
    };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function deleteArticleAction(
  articleId: string
): Promise<ActionResult> {
  try {
    const admin = await requirePermission("article:delete");
    const deleted = await articleService.deleteArticle(admin, articleId);

    revalidatePath("/");
    revalidatePath(`/berita/${deleted.slug}`);
    revalidatePath("/admin");

    return { ok: true, message: "Artikel dan gambar terkait berhasil dihapus." };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function createManualArticleAction(
  formData: FormData
): Promise<ActionResult<{ id: string; slug: string; status: ArticleStatus }>> {
  try {
    const admin = await requirePermission("article:create");
    const coverImageEntry = formData.get("coverImage");

    const { article, published } = await articleService.createManualArticle(
      admin,
      {
        title: String(formData.get("title") ?? ""),
        content: String(formData.get("content") ?? ""),
        category: String(formData.get("category") ?? "UMUM"),
        placement: String(formData.get("placement") ?? "FEED"),
        youtubeUrl: String(formData.get("youtubeUrl") ?? ""),
        senderName: String(formData.get("senderName") ?? ""),
        senderEmail: String(formData.get("senderEmail") ?? ""),
        senderPhone: String(formData.get("senderPhone") ?? ""),
        senderSocialPlatform: String(
          formData.get("senderSocialPlatform") ?? ""
        ),
        senderSocialHandle: String(formData.get("senderSocialHandle") ?? ""),
        publishImmediately: formData.get("publishImmediately") === "true",
        coverImageFile: coverImageEntry instanceof File ? coverImageEntry : null,
      }
    );

    if (published) {
      revalidatePath("/");
      revalidatePath(`/berita/${article.slug}`);
    }
    revalidatePath("/admin");

    return {
      ok: true,
      message: published
        ? "Artikel manual berhasil dibuat dan dipublikasikan."
        : "Artikel manual berhasil dibuat dengan status PENDING.",
      data: {
        id: article.id,
        slug: article.slug,
        status: article.status,
      },
    };
  } catch (error) {
    return handleActionError(error);
  }
}
