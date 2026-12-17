import {
  ArticlePlacement,
  ArticleStatus,
  type Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const articleRepository = {
  /**
   * Public query: ALWAYS enforces `status: PUBLISHED`.
   */
  async findPublishedList(limit = 40) {
    return prisma.article.findMany({
      where: { status: ArticleStatus.PUBLISHED },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      take: limit,
      select: {
        id: true,
        title: true,
        slug: true,
        content: true,
        coverImage: true,
        youtubeUrl: true,
        category: true,
        placement: true,
        senderName: true,
        senderSocialPlatform: true,
        senderSocialHandle: true,
        viewCount: true,
        shareCount: true,
        publishedAt: true,
      },
    });
  },

  /**
   * Public query: ALWAYS enforces `status: PUBLISHED`.
   */
  async findPublishedBySlug(slug: string) {
    return prisma.article.findFirst({
      where: { slug, status: ArticleStatus.PUBLISHED },
      select: {
        id: true,
        title: true,
        slug: true,
        content: true,
        coverImage: true,
        youtubeUrl: true,
        category: true,
        placement: true,
        senderName: true,
        senderSocialPlatform: true,
        senderSocialHandle: true,
        viewCount: true,
        shareCount: true,
        publishedAt: true,
      },
    });
  },

  async findById(id: string) {
    return prisma.article.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        slug: true,
        content: true,
        coverImage: true,
        youtubeUrl: true,
        category: true,
        placement: true,
        senderName: true,
        senderEmail: true,
        senderPhone: true,
        senderSocialPlatform: true,
        senderSocialHandle: true,
        viewCount: true,
        shareCount: true,
        status: true,
        rejectNote: true,
        publishedAt: true,
        reviewedById: true,
        createdAt: true,
      },
    });
  },

  async findAdminListByStatus(status: ArticleStatus, limit = 100) {
    return prisma.article.findMany({
      where: { status },
      orderBy: [{ createdAt: "desc" }],
      take: limit,
      include: {
        reviewedBy: { select: { name: true } },
      },
    });
  },

  async countByStatus(): Promise<Record<ArticleStatus, number>> {
    const grouped = await prisma.article.groupBy({
      by: ["status"],
      _count: { _all: true },
    });

    const counts: Record<ArticleStatus, number> = {
      PENDING: 0,
      PUBLISHED: 0,
      REJECTED: 0,
    };
    for (const row of grouped) {
      counts[row.status] = row._count._all;
    }
    return counts;
  },

  /**
   * Ensures only one PUBLISHED article holds the HERO_MAIN slot at a time.
   */
  async demoteOtherHeroMain(excludeArticleId: string) {
    return prisma.article.updateMany({
      where: {
        id: { not: excludeArticleId },
        placement: ArticlePlacement.HERO_MAIN,
      },
      data: {
        placement: ArticlePlacement.FEED,
      },
    });
  },

  async create(data: Prisma.ArticleUncheckedCreateInput) {
    return prisma.article.create({
      data,
      select: {
        id: true,
        title: true,
        slug: true,
        category: true,
        placement: true,
        status: true,
        createdAt: true,
      },
    });
  },

  async update(id: string, data: Prisma.ArticleUncheckedUpdateInput) {
    return prisma.article.update({
      where: { id },
      data,
      select: {
        id: true,
        title: true,
        slug: true,
        category: true,
        placement: true,
        status: true,
      },
    });
  },

  async delete(id: string) {
    return prisma.article.delete({
      where: { id },
    });
  },

  /**
   * Public counter increment: ONLY updates PUBLISHED articles.
   */
  async incrementViewCount(id: string) {
    const result = await prisma.article.updateMany({
      where: { id, status: ArticleStatus.PUBLISHED },
      data: { viewCount: { increment: 1 } },
    });
    return result.count > 0;
  },

  /**
   * Public counter increment: ONLY updates PUBLISHED articles.
   */
  async incrementShareCount(id: string) {
    const result = await prisma.article.updateMany({
      where: { id, status: ArticleStatus.PUBLISHED },
      data: { shareCount: { increment: 1 } },
    });
    return result.count > 0;
  },
};
