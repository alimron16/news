import {
  PublicNewsFeed,
  type PublicArticleCardItem,
} from "@/components/PublicNewsFeed";
import {
  ARTICLE_CATEGORIES,
  type ArticleCategoryValue,
} from "@/lib/article-meta";
import {
  formatDateIsoJakarta,
  formatDateSearchTokens,
  formatDateTimeId,
  stripHtmlTags,
} from "@/lib/format";
import {
  fetchYouTubeChannelInfo,
  getYouTubeEmbedUrl,
} from "@/lib/security/youtube";
import { adRepository } from "@/repositories/ad.repository";
import { articleRepository } from "@/repositories/article.repository";

// ISR: Revalidate every 60 seconds + on-demand via revalidatePath('/')
export const revalidate = 60;

interface HomePageProps {
  searchParams: Promise<{ kategori?: string }>;
}

const VALID_CATEGORIES = new Set<string>(
  ARTICLE_CATEGORIES.map((c) => c.value)
);

export default async function HomePage({ searchParams }: HomePageProps) {
  const [{ kategori }, rows, activeAds] = await Promise.all([
    searchParams,
    articleRepository.findPublishedList(40),
    adRepository.findActiveAds(),
  ]);

  const normalizedCategory = kategori?.toUpperCase();
  const initialCategory: ArticleCategoryValue | "ALL" =
    normalizedCategory && VALID_CATEGORIES.has(normalizedCategory)
      ? (normalizedCategory as ArticleCategoryValue)
      : "ALL";

  const youtubeInfos = await Promise.all(
    rows.map((row) =>
      row.youtubeUrl ? fetchYouTubeChannelInfo(row.youtubeUrl) : Promise.resolve(null)
    )
  );

  const articles: PublicArticleCardItem[] = rows.map((row, index) => {
    const plain = stripHtmlTags(row.content);
    const ytInfo = youtubeInfos[index];
    return {
      id: row.id,
      title: row.title,
      slug: row.slug,
      excerpt: plain.length > 165 ? `${plain.slice(0, 165)}...` : plain,
      content: row.content,
      coverImage: row.coverImage,
      youtubeEmbedUrl: getYouTubeEmbedUrl(row.youtubeUrl),
      youtubeChannelName: ytInfo?.channelName ?? null,
      youtubeChannelUrl: ytInfo?.channelUrl ?? null,
      hasVideo: Boolean(row.youtubeUrl),
      category: row.category,
      placement: row.placement,
      senderName: row.senderName,
      senderSocialPlatform: row.senderSocialPlatform,
      senderSocialHandle: row.senderSocialHandle,
      viewCount: row.viewCount,
      shareCount: row.shareCount,
      publishedAtIso: formatDateIsoJakarta(row.publishedAt),
      publishedAtSearchText: formatDateSearchTokens(row.publishedAt),
      publishedAtLabel: formatDateTimeId(row.publishedAt, "medium"),
      publishedAtFullLabel: formatDateTimeId(row.publishedAt, "full"),
    };
  });

  return (
    <PublicNewsFeed
      articles={articles}
      activeAds={activeAds}
      initialCategory={initialCategory}
    />
  );
}
