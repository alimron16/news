import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleShareBar } from "@/components/ArticleShareBar";
import { AuthorSocialBadge } from "@/components/AuthorSocialBadge";
import { UiIcon } from "@/components/UiIcon";
import { getCategoryMeta } from "@/lib/article-meta";
import { formatDateTimeId, stripHtmlTags } from "@/lib/format";
import {
  fetchYouTubeChannelInfo,
  getYouTubeEmbedUrl,
} from "@/lib/security/youtube";
import { articleRepository } from "@/repositories/article.repository";

// ISR: Revalidate every 60 seconds + on-demand via revalidatePath(`/berita/${slug}`)
export const revalidate = 60;

interface ArticlePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await articleRepository.findPublishedBySlug(slug);

  if (!article) {
    return { title: "Berita Tidak Ditemukan | WARTA GARDU" };
  }

  const plainText = stripHtmlTags(article.content);
  const description =
    plainText.length > 160 ? `${plainText.slice(0, 157)}...` : plainText;
  const ogImages = article.coverImage
    ? [{ url: article.coverImage, alt: article.title }]
    : undefined;

  return {
    title: `${article.title} | WARTA GARDU`,
    description,
    openGraph: {
      type: "article",
      siteName: "WARTA GARDU",
      title: article.title,
      description,
      url: `/berita/${article.slug}`,
      publishedTime: article.publishedAt?.toISOString(),
      authors: [article.senderName],
      ...(ogImages ? { images: ogImages } : {}),
    },
    twitter: {
      card: article.coverImage ? "summary_large_image" : "summary",
      title: article.title,
      description,
      ...(article.coverImage ? { images: [article.coverImage] } : {}),
    },
  };
}

export default async function ArticleDetailPage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const article = await articleRepository.findPublishedBySlug(slug);

  if (!article) {
    notFound();
  }

  const youtubeEmbedUrl = getYouTubeEmbedUrl(article.youtubeUrl);
  const youtubeChannel = article.youtubeUrl
    ? await fetchYouTubeChannelInfo(article.youtubeUrl)
    : null;
  const catMeta = getCategoryMeta(article.category);
  const plainContent = stripHtmlTags(article.content);
  const articleExcerpt =
    plainContent.length > 260
      ? `${plainContent.slice(0, 260)}...`
      : plainContent;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="nb-btn nb-btn-card">
          ← KEMBALI KE BERANDA
        </Link>
        <Link href="/kirim-berita" className="nb-btn nb-btn-lime">
          <UiIcon name="plus" className="h-4 w-4" />
          <span>KIRIM BERITA</span>
        </Link>
      </div>

      <article className="nb-card space-y-6 p-6 sm:p-8">
        <header className="space-y-4 border-b-[3px] border-dashed border-[#121212] pb-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/?kategori=${article.category}`}
                className={`nb-tag ${getCategoryMeta(article.category).tagBg}`}
              >
                {getCategoryMeta(article.category).label}
              </Link>
              <span className="nb-tag bg-[#B8F227]">TERVERIFIKASI REDAKSI</span>
            </div>
            <span className="font-mono-nb text-xs font-bold">
              {formatDateTimeId(article.publishedAt, "full")}
            </span>
          </div>

          <h1 className="font-display text-2xl leading-tight font-black sm:text-4xl">
            {article.title}
          </h1>

          <div className="font-mono-nb flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="rounded-full border-2 border-[#121212] bg-[#FFC837] px-3 py-1">
              PENULIS: {article.senderName.toUpperCase()}
            </span>
            <AuthorSocialBadge
              platform={article.senderSocialPlatform}
              handle={article.senderSocialHandle}
            />
          </div>
        </header>

        <ArticleShareBar
          articleId={article.id}
          slug={article.slug}
          title={article.title}
          excerpt={articleExcerpt}
          categoryLabel={catMeta.label}
          categoryAccentHex={catMeta.accentHex}
          coverImage={article.coverImage}
          senderName={article.senderName}
          publishedAtLabel={formatDateTimeId(article.publishedAt, "medium")}
          initialViews={article.viewCount}
          initialShares={article.shareCount}
        />

        {article.coverImage && (
          <div className="overflow-hidden rounded-xl border-[3px] border-[#121212] bg-[#E8E2D2] shadow-[4px_4px_0px_#121212]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={article.coverImage}
              alt={article.title}
              className="max-h-[480px] w-full object-cover"
            />
          </div>
        )}

        {youtubeEmbedUrl && (
          <section
            aria-label="Video YouTube terkait"
            className="overflow-hidden rounded-xl border-[3px] border-[#121212] bg-[#121212] shadow-[5px_5px_0px_#121212]"
          >
            <div className="font-mono-nb flex flex-wrap items-center justify-between gap-2 border-b-[2.5px] border-[#121212] bg-[#FF5CA8] px-3.5 py-2 text-xs font-bold text-[#121212]">
              <span className="inline-flex items-center gap-1.5">
                <UiIcon name="play" className="h-3.5 w-3.5" />
                <span>VIDEO LIPUTAN YOUTUBE</span>
              </span>
              {youtubeChannel?.channelUrl ? (
                <a
                  href={youtubeChannel.channelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 truncate rounded-md border-2 border-[#121212] bg-[#FFFDF7] px-2 py-0.5 text-[11px] hover:bg-[#FFC837]"
                >
                  <span>KANAL: {youtubeChannel.channelName.toUpperCase()}</span>
                  <UiIcon name="external" className="h-3 w-3" />
                </a>
              ) : (
                <span className="truncate rounded-md border-2 border-[#121212] bg-[#FFFDF7] px-2 py-0.5 text-[11px]">
                  KANAL:{" "}
                  {(youtubeChannel?.channelName ?? "YOUTUBE").toUpperCase()}
                </span>
              )}
            </div>
            <div className="aspect-video w-full">
              <iframe
                src={youtubeEmbedUrl}
                title={`Video: ${article.title}`}
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                className="h-full w-full border-0"
              />
            </div>
          </section>
        )}

        {/* Content has already been sanitized on write with isomorphic-dompurify */}
        <div
          className="article-content"
          dangerouslySetInnerHTML={{ __html: article.content }}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 border-t-[3px] border-dashed border-[#121212] pt-5">
          <span className="font-mono-nb text-xs font-bold">
            WARTA GARDU · ARSIP TERPUBLIKASI
          </span>
          <Link href="/" className="nb-btn nb-btn-ink">
            LIHAT BERITA LAINNYA →
          </Link>
        </div>
      </article>
    </div>
  );
}
