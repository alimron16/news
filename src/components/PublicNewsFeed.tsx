"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AdSlotCard } from "@/components/AdSlotCard";
import { ArticleShareBar } from "@/components/ArticleShareBar";
import { AuthorSocialBadge } from "@/components/AuthorSocialBadge";
import { UiIcon } from "@/components/UiIcon";
import {
  ARTICLE_CATEGORIES,
  getCategoryMeta,
  type ArticleCategoryValue,
  type ArticlePlacementValue,
} from "@/lib/article-meta";
import type { SocialPlatformValue } from "@/lib/social";
import type { AdBannerDTO } from "@/repositories/ad.repository";

export interface PublicArticleCardItem {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImage: string | null;
  youtubeEmbedUrl: string | null;
  youtubeChannelName?: string | null;
  youtubeChannelUrl?: string | null;
  hasVideo?: boolean;
  category: ArticleCategoryValue;
  placement: ArticlePlacementValue;
  senderName: string;
  senderSocialPlatform: SocialPlatformValue | null;
  senderSocialHandle: string | null;
  viewCount: number;
  shareCount: number;
  publishedAtIso?: string | null;
  publishedAtSearchText?: string;
  publishedAtLabel: string;
  publishedAtFullLabel: string;
}

interface PublicNewsFeedProps {
  articles: PublicArticleCardItem[];
  activeAds?: AdBannerDTO[];
  initialCategory?: ArticleCategoryValue | "ALL";
}

export function PublicNewsFeed({
  articles,
  activeAds = [],
  initialCategory = "ALL",
}: PublicNewsFeedProps) {
  const [selectedCategory, setSelectedCategory] = useState<
    ArticleCategoryValue | "ALL"
  >(initialCategory);
  const [query, setQuery] = useState("");
  const [activeArticle, setActiveArticle] =
    useState<PublicArticleCardItem | null>(null);
  const [liveStats, setLiveStats] = useState<
    Record<string, { viewCount: number; shareCount: number }>
  >({});

  // Sync category filter when user navigates via Sidebar or Footer links (`/?kategori=...`)
  useEffect(() => {
    setSelectedCategory(initialCategory);
  }, [initialCategory]);

  function getStats(article: PublicArticleCardItem) {
    return (
      liveStats[article.id] ?? {
        viewCount: article.viewCount,
        shareCount: article.shareCount,
      }
    );
  }

  useEffect(() => {
    if (!activeArticle) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setActiveArticle(null);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [activeArticle]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: articles.length };
    for (const cat of ARTICLE_CATEGORIES) {
      counts[cat.value] = 0;
    }
    for (const article of articles) {
      counts[article.category] = (counts[article.category] ?? 0) + 1;
    }
    return counts;
  }, [articles]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((a) => {
      if (selectedCategory !== "ALL" && a.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.excerpt.toLowerCase().includes(q) ||
        a.senderName.toLowerCase().includes(q) ||
        a.publishedAtLabel.toLowerCase().includes(q) ||
        a.publishedAtFullLabel.toLowerCase().includes(q) ||
        (a.publishedAtSearchText ?? "").includes(q)
      );
    });
  }, [articles, selectedCategory, query]);

  const usePlacementHero =
    selectedCategory === "ALL" && !query.trim() && filtered.length > 0;

  const adSlot1 = useMemo(
    () => activeAds.find((ad) => ad.slot === "HERO_AD_1") ?? null,
    [activeAds]
  );
  const adSlot2 = useMemo(
    () => activeAds.find((ad) => ad.slot === "HERO_AD_2") ?? null,
    [activeAds]
  );

  const sideArticleSlotsNeeded = (adSlot1 ? 0 : 1) + (adSlot2 ? 0 : 1);

  const { heroMain, heroSide, gridArticles } = useMemo(() => {
    if (!usePlacementHero) {
      return {
        heroMain: null as PublicArticleCardItem | null,
        heroSide: [] as PublicArticleCardItem[],
        gridArticles: filtered,
      };
    }

    const usedIds = new Set<string>();

    const main =
      filtered.find((a) => a.placement === "HERO_MAIN") ?? filtered[0] ?? null;
    if (main) usedIds.add(main.id);

    const side: PublicArticleCardItem[] = [];
    if (sideArticleSlotsNeeded > 0) {
      const explicitSide = filtered
        .filter((a) => !usedIds.has(a.id) && a.placement === "HERO_SIDE")
        .slice(0, sideArticleSlotsNeeded);
      for (const item of explicitSide) {
        usedIds.add(item.id);
        side.push(item);
      }

      if (side.length < sideArticleSlotsNeeded) {
        const fillers = filtered
          .filter((a) => !usedIds.has(a.id))
          .slice(0, sideArticleSlotsNeeded - side.length);
        for (const item of fillers) {
          usedIds.add(item.id);
          side.push(item);
        }
      }
    }

    const rest = filtered.filter((a) => !usedIds.has(a.id));

    return { heroMain: main, heroSide: side, gridArticles: rest };
  }, [filtered, usePlacementHero, sideArticleSlotsNeeded]);

  const activeCategoryLabel =
    selectedCategory === "ALL"
      ? "SEMUA KABAR GARDU"
      : `RUBRIK ${getCategoryMeta(selectedCategory).label.toUpperCase()}`;

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Category Selector (Dropdown on Mobile, Chips on Tablet/Desktop) + Search */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-4">
        {/* Mobile Category Dropdown */}
        <div className="md:hidden">
          <label htmlFor="mobile-category-select" className="sr-only">
            Pilih Kategori Berita
          </label>
          <select
            id="mobile-category-select"
            value={selectedCategory}
            onChange={(e) =>
              setSelectedCategory(
                e.target.value as ArticleCategoryValue | "ALL"
              )
            }
            className="font-mono-nb w-full min-h-[42px] rounded-full border-[3px] border-[#121212] bg-[#FFC837] px-4 py-2 text-sm font-bold text-[#121212] shadow-[4px_4px_0px_#121212] focus:outline-none"
          >
            <option value="ALL">
              RUBRIK: SEMUA ({categoryCounts.ALL})
            </option>
            {ARTICLE_CATEGORIES.map((cat) => (
              <option key={cat.value} value={cat.value}>
                RUBRIK: {cat.label.toUpperCase()} ({categoryCounts[cat.value] ?? 0})
              </option>
            ))}
          </select>
        </div>

        {/* Desktop/Tablet Category Chips */}
        <div className="hidden flex-wrap items-center gap-2 md:flex">
          <button
            type="button"
            onClick={() => setSelectedCategory("ALL")}
            className={`nb-chip shrink-0 cursor-pointer ${
              selectedCategory === "ALL" ? "nb-chip-active" : ""
            }`}
          >
            <span>SEMUA</span>
            <span className="rounded-full bg-[#121212] px-1.5 py-0.5 text-[10px] text-[#FFFDF7]">
              {categoryCounts.ALL}
            </span>
          </button>

          {ARTICLE_CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              type="button"
              onClick={() => setSelectedCategory(cat.value)}
              className={`nb-chip shrink-0 cursor-pointer ${
                selectedCategory === cat.value ? "nb-chip-active" : ""
              }`}
            >
              <span>{cat.label.toUpperCase()}</span>
              <span className="rounded-full bg-[#121212] px-1.5 py-0.5 text-[10px] text-[#FFFDF7]">
                {categoryCounts[cat.value] ?? 0}
              </span>
            </button>
          ))}
        </div>

        <div className="nb-search-pill w-full md:max-w-xs">
          <UiIcon name="search" className="mr-2 h-4 w-4 text-[#121212]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari judul, penulis, tanggal..."
            aria-label="Cari berita berdasarkan judul, penulis, atau tanggal"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="ml-1 inline-flex cursor-pointer items-center text-[#121212]"
              aria-label="Hapus pencarian"
            >
              <UiIcon name="close" className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="nb-card p-10 text-center">
          <div className="font-display mb-2 text-2xl font-black">
            {articles.length === 0
              ? "Belum Ada Berita Terpublikasi"
              : "Berita Tidak Ditemukan"}
          </div>
          <p className="mx-auto mb-5 max-w-md text-sm text-neutral-700">
            {articles.length === 0
              ? "Jadilah yang pertama mengirim berita ke meja redaksi WARTA GARDU."
              : "Tidak ada berita pada kategori atau kata kunci yang dipilih."}
          </p>
          {articles.length === 0 ? (
            <Link href="/kirim-berita" className="nb-btn nb-btn-lime">
              ＋ KIRIM BERITA PERTAMA →
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("ALL");
                setQuery("");
              }}
              className="nb-btn nb-btn-amber"
            >
              TAMPILKAN SEMUA BERITA
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Hero Spotlight Grid (1.5fr 1fr) */}
          {heroMain && (
            <section
              aria-label="Sorotan utama"
              className="grid gap-6 lg:grid-cols-[1.5fr_1fr]"
            >
              {/* Main Amber Hero Card (HERO_MAIN) */}
              <article className="nb-card-hero flex flex-col justify-between p-4 sm:p-6">
                <div>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`nb-tag ${
                          getCategoryMeta(heroMain.category).tagBg
                        }`}
                      >
                        {getCategoryMeta(heroMain.category).label}
                      </span>
                      <span className="nb-tag inline-flex items-center gap-1 bg-[#FFFDF7]">
                        <UiIcon name="star" className="h-3 w-3" />
                        <span>SOROTAN UTAMA</span>
                      </span>
                      {heroMain.hasVideo && (
                        <span className="nb-tag inline-flex items-center gap-1 bg-[#FF5CA8]">
                          <UiIcon name="play" className="h-3 w-3" />
                          <span>VIDEO</span>
                        </span>
                      )}
                    </div>
                    <span className="font-mono-nb text-xs font-bold">
                      {heroMain.publishedAtLabel}
                    </span>
                  </div>

                  <h1 className="font-display mb-3 text-2xl leading-tight font-black sm:text-4xl">
                    <button
                      type="button"
                      onClick={() => setActiveArticle(heroMain)}
                      className="cursor-pointer text-left hover:underline"
                    >
                      {heroMain.title}
                    </button>
                  </h1>

                  {heroMain.coverImage && (
                    <button
                      type="button"
                      onClick={() => setActiveArticle(heroMain)}
                      className="mb-4 block w-full cursor-pointer overflow-hidden rounded-[10px] border-[2.5px] border-[#121212] bg-[#E8E2D2]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={heroMain.coverImage}
                        alt={heroMain.title}
                        className="h-56 w-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                      />
                    </button>
                  )}

                  <p className="mb-4 text-[0.95rem] text-[#1a1a1a]">
                    {heroMain.excerpt}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-dashed border-[#121212] pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-nb text-xs font-bold">
                      OLEH: {heroMain.senderName.toUpperCase()}
                    </span>
                    <AuthorSocialBadge
                      platform={heroMain.senderSocialPlatform}
                      handle={heroMain.senderSocialHandle}
                      compact
                    />
                    <span className="font-mono-nb inline-flex items-center gap-2 text-[11px] font-bold opacity-80">
                      <span className="inline-flex items-center gap-1">
                        <UiIcon name="eye" className="h-3.5 w-3.5" />
                        {getStats(heroMain).viewCount}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <UiIcon name="share" className="h-3 w-3" />
                        {getStats(heroMain).shareCount}
                      </span>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveArticle(heroMain)}
                    className="nb-btn nb-btn-ink"
                  >
                    BACA SELENGKAPNYA →
                  </button>
                </div>
              </article>

              {/* Right Side Stack (Ads if active, otherwise HERO_SIDE articles) */}
              <div className="flex flex-col gap-5">
                {(() => {
                  const slots = [adSlot1, adSlot2];
                  let sideIdx = 0;
                  return slots.map((ad, slotIdx) => {
                    if (ad) {
                      return <AdSlotCard key={ad.id} ad={ad} />;
                    }
                    const item = heroSide[sideIdx++];
                    if (!item) {
                      return (
                        <div
                          key={`cta-slot-${slotIdx}`}
                          className="nb-card flex flex-1 flex-col justify-between bg-[#B8F227] p-5"
                        >
                          <div>
                            <span className="nb-tag mb-3 bg-[#FFFDF7]">
                              RUANG WARGA
                            </span>
                            <h2 className="font-display mb-2 text-xl font-black">
                              Punya Kabar Menarik di Sekitarmu?
                            </h2>
                            <p className="mb-4 text-sm font-medium text-[#121212]">
                              Kirim berita langsung tanpa ribet bikin akun. Tim
                              redaksi akan memverifikasi dan menayangkannya.
                            </p>
                          </div>
                          <Link
                            href="/kirim-berita"
                            className="nb-btn nb-btn-ink w-fit"
                          >
                            ＋ KIRIM BERITA SEKARANG →
                          </Link>
                        </div>
                      );
                    }
                    const catMeta = getCategoryMeta(item.category);
                    return (
                      <article
                        key={item.id}
                        className="nb-card nb-card-hover flex flex-1 flex-col justify-between p-5"
                      >
                        <div>
                          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className={`nb-tag ${catMeta.tagBg}`}>
                                {catMeta.label}
                              </span>
                              {item.hasVideo && (
                                <span className="nb-tag inline-flex items-center gap-1 bg-[#FF5CA8]">
                                  <UiIcon name="play" className="h-3 w-3" />
                                  <span>VIDEO</span>
                                </span>
                              )}
                            </div>
                            <span className="font-mono-nb text-xs opacity-80">
                              {item.publishedAtLabel}
                            </span>
                          </div>
                          {item.coverImage && (
                            <button
                              type="button"
                              onClick={() => setActiveArticle(item)}
                              className="mb-3 block w-full cursor-pointer overflow-hidden rounded-[10px] border-[2.5px] border-[#121212] bg-[#E8E2D2]"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={item.coverImage}
                                alt={item.title}
                                className="h-36 w-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                              />
                            </button>
                          )}
                          <h2 className="font-display mb-2 text-xl leading-snug font-bold">
                            <button
                              type="button"
                              onClick={() => setActiveArticle(item)}
                              className="cursor-pointer text-left hover:underline"
                            >
                              {item.title}
                            </button>
                          </h2>
                          <p className="mb-3 text-sm text-neutral-700">
                            {item.excerpt}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-dashed border-[#121212] pt-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono-nb text-xs font-bold">
                              {item.senderName}
                            </span>
                            <AuthorSocialBadge
                              platform={item.senderSocialPlatform}
                              handle={item.senderSocialHandle}
                              compact
                            />
                            <span className="font-mono-nb inline-flex items-center gap-2 text-[11px] opacity-75">
                              <span className="inline-flex items-center gap-1">
                                <UiIcon name="eye" className="h-3.5 w-3.5" />
                                {getStats(item).viewCount}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <UiIcon name="share" className="h-3 w-3" />
                                {getStats(item).shareCount}
                              </span>
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveArticle(item)}
                            className="nb-btn nb-btn-ink px-3 py-1.5 text-xs"
                          >
                            BACA →
                          </button>
                        </div>
                      </article>
                    );
                  });
                })()}
              </div>
            </section>
          )}

          {/* Section Head + 3-Column Feed Grid */}
          {(gridArticles.length > 0 || !usePlacementHero) && (
            <section aria-label="Daftar berita">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="nb-section-title">
                  {query.trim()
                    ? `HASIL PENCARIAN: "${query.trim().toUpperCase()}"`
                    : activeCategoryLabel}
                </h2>
                <span className="font-mono-nb text-xs font-bold">
                  {filtered.length} BERITA TERPUBLIKASI
                </span>
              </div>

              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {gridArticles.map((article) => {
                  const catMeta = getCategoryMeta(article.category);
                  return (
                    <article
                      key={article.id}
                      className="nb-card nb-card-hover flex flex-col justify-between p-5"
                    >
                      <div>
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`nb-tag ${catMeta.tagBg}`}>
                              {catMeta.label}
                            </span>
                            {article.hasVideo && (
                              <span className="nb-tag inline-flex items-center gap-1 bg-[#FF5CA8]">
                                <UiIcon name="play" className="h-3 w-3" />
                                <span>VIDEO</span>
                              </span>
                            )}
                          </div>
                          <span className="font-mono-nb text-xs opacity-80">
                            {article.publishedAtLabel}
                          </span>
                        </div>

                        {article.coverImage && (
                          <button
                            type="button"
                            onClick={() => setActiveArticle(article)}
                            className="mb-3 block w-full cursor-pointer overflow-hidden rounded-[10px] border-[2.5px] border-[#121212] bg-[#E8E2D2]"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={article.coverImage}
                              alt={article.title}
                              className="h-44 w-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                            />
                          </button>
                        )}

                        <h3 className="font-display mb-2 text-lg leading-snug font-bold">
                          <button
                            type="button"
                            onClick={() => setActiveArticle(article)}
                            className="cursor-pointer text-left hover:underline"
                          >
                            {article.title}
                          </button>
                        </h3>

                        <p className="mb-4 text-sm text-neutral-700">
                          {article.excerpt}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-dashed border-[#121212] pt-3">
                        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                          <span className="font-mono-nb truncate text-xs font-bold">
                            {article.senderName}
                          </span>
                          <AuthorSocialBadge
                            platform={article.senderSocialPlatform}
                            handle={article.senderSocialHandle}
                            compact
                          />
                          <span className="font-mono-nb inline-flex items-center gap-2 text-[11px] opacity-75">
                            <span className="inline-flex items-center gap-1">
                              <UiIcon name="eye" className="h-3.5 w-3.5" />
                              {getStats(article).viewCount}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <UiIcon name="share" className="h-3 w-3" />
                              {getStats(article).shareCount}
                            </span>
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveArticle(article)}
                          className="nb-btn nb-btn-ink shrink-0 px-3 py-1.5 text-xs"
                        >
                          BACA →
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}

      {/* Wide Reader Popup Modal (Mobile-first sheet -> Wide desktop modal) */}
      {activeArticle && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reader-modal-title"
          onClick={() => setActiveArticle(null)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#121212]/70 p-0 backdrop-blur-[2px] sm:items-center sm:p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-[94dvh] w-full max-w-6xl flex-col overflow-hidden rounded-t-2xl border-t-[3px] border-[#121212] bg-[#FFFDF7] sm:h-auto sm:max-h-[94dvh] sm:rounded-2xl sm:border-[3px] sm:shadow-[10px_10px_0px_#121212]"
          >
            {/* Modal Sticky Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#121212] bg-[#FFC837] px-4 py-2.5 sm:px-5 sm:py-3">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span
                  className={`nb-tag ${
                    getCategoryMeta(activeArticle.category).tagBg
                  }`}
                >
                  {getCategoryMeta(activeArticle.category).label}
                </span>
                {activeArticle.hasVideo && (
                  <span className="nb-tag inline-flex items-center gap-1 bg-[#FF5CA8]">
                    <UiIcon name="play" className="h-3 w-3" />
                    <span>VIDEO</span>
                  </span>
                )}
                <span className="font-mono-nb hidden text-xs font-bold md:inline">
                  {activeArticle.publishedAtFullLabel}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveArticle(null)}
                  className="nb-btn nb-btn-pink px-3 py-1 text-xs"
                >
                  TUTUP [X]
                </button>
              </div>
            </div>

            {/* Modal Scrollable Reader Body */}
            <div className="space-y-5 overflow-y-auto p-4 sm:space-y-6 sm:p-8 lg:p-10">
              <header className="space-y-3 border-b-[3px] border-dashed border-[#121212] pb-5">
                <h2
                  id="reader-modal-title"
                  className="font-display text-2xl leading-tight font-black text-[#121212] sm:text-4xl"
                >
                  {activeArticle.title}
                </h2>
                <div className="font-mono-nb flex flex-wrap items-center gap-2 text-xs font-bold">
                  <span className="rounded-full border-2 border-[#121212] bg-[#B8F227] px-3 py-1">
                    PENULIS: {activeArticle.senderName.toUpperCase()}
                  </span>
                  <AuthorSocialBadge
                    platform={activeArticle.senderSocialPlatform}
                    handle={activeArticle.senderSocialHandle}
                  />
                  <span className="text-neutral-700 sm:hidden">
                    {activeArticle.publishedAtLabel}
                  </span>
                </div>
              </header>

              <ArticleShareBar
                articleId={activeArticle.id}
                slug={activeArticle.slug}
                title={activeArticle.title}
                excerpt={activeArticle.excerpt}
                categoryLabel={getCategoryMeta(activeArticle.category).label}
                categoryAccentHex={
                  getCategoryMeta(activeArticle.category).accentHex
                }
                coverImage={activeArticle.coverImage}
                senderName={activeArticle.senderName}
                publishedAtLabel={activeArticle.publishedAtLabel}
                initialViews={getStats(activeArticle).viewCount}
                initialShares={getStats(activeArticle).shareCount}
                onStatsChange={(stats) =>
                  setLiveStats((prev) => ({
                    ...prev,
                    [activeArticle.id]: stats,
                  }))
                }
              />

              {activeArticle.coverImage && (
                <div className="overflow-hidden rounded-xl border-[3px] border-[#121212] bg-[#E8E2D2] shadow-[4px_4px_0px_#121212]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activeArticle.coverImage}
                    alt={activeArticle.title}
                    className="max-h-[520px] w-full object-cover"
                  />
                </div>
              )}

              {activeArticle.youtubeEmbedUrl && (
                <section
                  aria-label="Video YouTube terkait"
                  className="overflow-hidden rounded-xl border-[3px] border-[#121212] bg-[#121212] shadow-[5px_5px_0px_#121212]"
                >
                  <div className="font-mono-nb flex flex-wrap items-center justify-between gap-2 border-b-[2.5px] border-[#121212] bg-[#FF5CA8] px-3.5 py-2 text-xs font-bold text-[#121212]">
                    <span className="inline-flex items-center gap-1.5">
                      <UiIcon name="play" className="h-3.5 w-3.5" />
                      <span>VIDEO LIPUTAN YOUTUBE</span>
                    </span>
                    {activeArticle.youtubeChannelUrl ? (
                      <a
                        href={activeArticle.youtubeChannelUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 truncate rounded-md border-2 border-[#121212] bg-[#FFFDF7] px-2 py-0.5 text-[11px] hover:bg-[#FFC837]"
                      >
                        <span>
                          KANAL:{" "}
                          {(
                            activeArticle.youtubeChannelName ?? "YOUTUBE"
                          ).toUpperCase()}
                        </span>
                        <UiIcon name="external" className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="truncate rounded-md border-2 border-[#121212] bg-[#FFFDF7] px-2 py-0.5 text-[11px]">
                        KANAL:{" "}
                        {(activeArticle.youtubeChannelName ?? "YOUTUBE").toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="aspect-video w-full">
                    <iframe
                      src={activeArticle.youtubeEmbedUrl}
                      title={`Video: ${activeArticle.title}`}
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
                dangerouslySetInnerHTML={{ __html: activeArticle.content }}
              />

              <div className="border-t-[3px] border-dashed border-[#121212] pt-4">
                <span className="font-mono-nb text-xs font-bold text-neutral-700">
                  Tekan ESC atau klik di luar popup untuk menutup.
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
