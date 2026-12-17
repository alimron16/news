import { ArticleStatus } from "@prisma/client";
import {
  AdminModerationDashboard,
  type DashboardArticleItem,
} from "@/components/AdminModerationDashboard";
import { AdminNav } from "@/components/AdminNav";
import { requirePagePermission } from "@/lib/authorization";
import { formatDateTimeId } from "@/lib/format";
import { articleRepository } from "@/repositories/article.repository";

interface AdminDashboardPageProps {
  searchParams: Promise<{ status?: string }>;
}

const VALID_STATUSES = new Set<ArticleStatus>([
  ArticleStatus.PENDING,
  ArticleStatus.PUBLISHED,
  ArticleStatus.REJECTED,
]);

export default async function AdminDashboardPage({
  searchParams,
}: AdminDashboardPageProps) {
  const admin = await requirePagePermission("article:read");

  const { status: statusParam } = await searchParams;
  const activeStatus: ArticleStatus =
    statusParam && VALID_STATUSES.has(statusParam as ArticleStatus)
      ? (statusParam as ArticleStatus)
      : ArticleStatus.PENDING;

  const [counts, rows] = await Promise.all([
    articleRepository.countByStatus(),
    articleRepository.findAdminListByStatus(activeStatus, 100),
  ]);

  const articles: DashboardArticleItem[] = rows.map((row) => ({
    id: row.id,
    title: row.title,
    slug: row.slug,
    coverImage: row.coverImage,
    hasVideo: Boolean(row.youtubeUrl),
    category: row.category,
    placement: row.placement,
    senderName: row.senderName,
    senderEmail: row.senderEmail,
    senderPhone: row.senderPhone,
    senderSocialPlatform: row.senderSocialPlatform,
    senderSocialHandle: row.senderSocialHandle,
    viewCount: row.viewCount,
    shareCount: row.shareCount,
    status: row.status,
    rejectNote: row.rejectNote,
    publishedAt: row.publishedAt ? formatDateTimeId(row.publishedAt) : null,
    createdAt: formatDateTimeId(row.createdAt),
    reviewedByName: row.reviewedBy?.name ?? null,
  }));

  return (
    <div className="min-h-screen">
      <AdminNav admin={admin} activePath="/admin" />
      <main className="mx-auto max-w-[1180px] px-4 pt-7 pb-16">
        <AdminModerationDashboard
          role={admin.role}
          activeStatus={activeStatus}
          counts={counts}
          articles={articles}
        />
      </main>
    </div>
  );
}
