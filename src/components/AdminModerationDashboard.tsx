"use client";

import type {
  ArticleCategory,
  ArticlePlacement,
  ArticleStatus,
  SocialPlatform,
} from "@prisma/client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import {
  createManualArticleAction,
  deleteArticleAction,
  publishArticleAction,
  rejectArticleAction,
  updateArticleSlotAction,
} from "@/actions/article.actions";
import { AuthorSocialBadge } from "@/components/AuthorSocialBadge";
import { UiIcon } from "@/components/UiIcon";
import {
  ARTICLE_CATEGORIES,
  ARTICLE_PLACEMENTS,
  getCategoryMeta,
  getPlacementMeta,
} from "@/lib/article-meta";
import { hasPermission, type RoleName } from "@/lib/permissions";
import { SOCIAL_PLATFORMS } from "@/lib/social";

export interface DashboardArticleItem {
  id: string;
  title: string;
  slug: string;
  coverImage: string | null;
  hasVideo?: boolean;
  category: ArticleCategory;
  placement: ArticlePlacement;
  senderName: string;
  senderEmail: string | null;
  senderPhone: string | null;
  senderSocialPlatform: SocialPlatform | null;
  senderSocialHandle: string | null;
  viewCount: number;
  shareCount: number;
  status: ArticleStatus;
  rejectNote: string | null;
  publishedAt: string | null;
  createdAt: string;
  reviewedByName: string | null;
}

interface AdminModerationDashboardProps {
  role: RoleName;
  activeStatus: ArticleStatus;
  counts: Record<ArticleStatus, number>;
  articles: DashboardArticleItem[];
}

const STATUS_BADGE_BG: Record<ArticleStatus, string> = {
  PENDING: "bg-[#FFC837]",
  PUBLISHED: "bg-[#B8F227]",
  REJECTED: "bg-[#FF5CA8]",
};

export function AdminModerationDashboard({
  role,
  activeStatus,
  counts,
  articles,
}: AdminModerationDashboardProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState("");

  // Inline Publish / Slot-Placement drawer state
  const [slotPanel, setSlotPanel] = useState<{
    articleId: string;
    mode: "publish" | "slot";
    category: ArticleCategory;
    placement: ArticlePlacement;
  } | null>(null);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const createFormRef = useRef<HTMLFormElement>(null);

  const canCreate = hasPermission(role, "article:create");
  const canEdit = hasPermission(role, "article:edit");
  const canPublish = hasPermission(role, "article:publish");
  const canReject = hasPermission(role, "article:reject");
  const canDelete = hasPermission(role, "article:delete");

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return articles;
    return articles.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.senderName.toLowerCase().includes(q) ||
        (a.senderEmail ?? "").toLowerCase().includes(q) ||
        (a.senderSocialHandle ?? "").toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
    );
  }, [articles, searchQuery]);

  function openSlotPanel(
    article: DashboardArticleItem,
    mode: "publish" | "slot"
  ) {
    setRejectingId(null);
    if (
      slotPanel &&
      slotPanel.articleId === article.id &&
      slotPanel.mode === mode
    ) {
      setSlotPanel(null);
      return;
    }
    setSlotPanel({
      articleId: article.id,
      mode,
      category: article.category,
      placement: article.placement,
    });
  }

  function handleConfirmSlotPanel() {
    if (!slotPanel) return;
    setFeedback(null);

    startTransition(async () => {
      const res =
        slotPanel.mode === "publish"
          ? await publishArticleAction({
              id: slotPanel.articleId,
              category: slotPanel.category,
              placement: slotPanel.placement,
            })
          : await updateArticleSlotAction({
              id: slotPanel.articleId,
              category: slotPanel.category,
              placement: slotPanel.placement,
            });

      if (res.ok) {
        setSlotPanel(null);
        setFeedback({
          type: "success",
          text: res.message || "Berhasil diperbarui.",
        });
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          text: res.error || "Gagal memproses aksi.",
        });
      }
    });
  }

  function handleRejectSubmit(articleId: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await rejectArticleAction({ id: articleId, rejectNote });
      if (res.ok) {
        setRejectingId(null);
        setRejectNote("");
        setFeedback({
          type: "success",
          text: res.message || "Artikel ditolak.",
        });
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          text: res.error || "Gagal menolak artikel.",
        });
      }
    });
  }

  function handleDelete(articleId: string, title: string) {
    const confirmed = window.confirm(
      `Hapus permanen artikel "${title}" beserta gambarnya?`
    );
    if (!confirmed) return;

    setFeedback(null);
    startTransition(async () => {
      const res = await deleteArticleAction(articleId);
      if (res.ok) {
        setFeedback({
          type: "success",
          text: res.message || "Artikel dihapus.",
        });
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          text: res.error || "Gagal menghapus artikel.",
        });
      }
    });
  }

  function handleCreateManual(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setFeedback(null);

    startTransition(async () => {
      const res = await createManualArticleAction(formData);
      if (res.ok) {
        createFormRef.current?.reset();
        setShowCreateForm(false);
        setFeedback({ type: "success", text: res.message || "Artikel dibuat." });
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          text: res.error || "Gagal membuat artikel.",
        });
      }
    });
  }

  const statCards: Array<{
    status: ArticleStatus;
    label: string;
    bg: string;
    desc: string;
  }> = [
    {
      status: "PENDING",
      label: "ANTREAN PENDING",
      bg: "bg-[#FFC837]",
      desc: "Menunggu moderasi",
    },
    {
      status: "PUBLISHED",
      label: "TERPUBLIKASI",
      bg: "bg-[#B8F227]",
      desc: "Tayang di portal publik",
    },
    {
      status: "REJECTED",
      label: "DITOLAK",
      bg: "bg-[#FF5CA8]",
      desc: "Dengan catatan redaksi",
    },
  ];

  return (
    <div className="space-y-7">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="nb-section-title">DASHBOARD MODERASI</h1>
          <p className="mt-2 text-sm font-medium text-neutral-700">
            Tinjau kiriman warga, tentukan kategori &amp; posisi card beranda,
            lalu publikasikan atau tolak dengan catatan.
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className={`nb-btn ${showCreateForm ? "nb-btn-pink" : "nb-btn-lime"}`}
          >
            <UiIcon
              name={showCreateForm ? "close" : "plus"}
              className="h-4 w-4"
            />
            <span>
              {showCreateForm ? "TUTUP FORM" : "BUAT BERITA MANUAL"}
            </span>
          </button>
        )}
      </div>

      {/* KPI Summary Strip (compact 3-col even on mobile) */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        {statCards.map((card) => {
          const isActive = activeStatus === card.status;
          return (
            <Link
              key={card.status}
              href={`/admin?status=${card.status}`}
              className={`nb-card nb-card-hover block p-3 sm:p-5 ${card.bg} ${
                isActive ? "ring-2 ring-[#121212] ring-offset-2 sm:ring-4" : ""
              }`}
            >
              <div className="font-mono-nb flex items-center justify-between gap-1 text-[10px] font-bold sm:text-xs">
                <span className="truncate">{card.status}</span>
                {isActive && (
                  <span className="hidden rounded-full bg-[#121212] px-2 py-0.5 text-[10px] text-[#FFFDF7] sm:inline">
                    AKTIF
                  </span>
                )}
              </div>
              <div className="font-display mt-1 text-2xl font-black text-[#121212] sm:mt-2 sm:text-4xl">
                {counts[card.status] ?? 0}
              </div>
              <div className="mt-0.5 hidden text-xs font-semibold text-[#121212]/80 sm:block">
                {card.desc}
              </div>
            </Link>
          );
        })}
      </div>

      {feedback && (
        <div
          className={`font-mono-nb flex items-center gap-2 rounded-xl border-[3px] border-[#121212] p-3.5 text-xs font-bold shadow-[4px_4px_0px_#121212] ${
            feedback.type === "success" ? "bg-[#B8F227]" : "bg-[#FF5CA8]"
          }`}
        >
          <UiIcon
            name={feedback.type === "success" ? "check" : "alert"}
            className="h-4 w-4"
          />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Manual Article Form */}
      {canCreate && showCreateForm && (
        <form
          ref={createFormRef}
          onSubmit={handleCreateManual}
          className="nb-card space-y-4 p-6"
        >
          <div className="flex items-center justify-between border-b-2 border-dashed border-[#121212] pb-3">
            <h2 className="font-display text-xl font-black">
              Upload Berita Manual
            </h2>
            <span className="nb-tag bg-[#2CEAA3]">REDAKSI</span>
          </div>

          <div>
            <label className="nb-label">Judul Berita *</label>
            <input
              name="title"
              type="text"
              required
              minLength={10}
              maxLength={200}
              placeholder="Minimal 10 karakter"
              className="nb-input"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="nb-label">Kategori Berita *</label>
              <select name="category" defaultValue="UMUM" className="nb-input">
                {ARTICLE_CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="nb-label">Posisi Card di Beranda</label>
              <select name="placement" defaultValue="FEED" className="nb-input">
                {ARTICLE_PLACEMENTS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="nb-label">Link Video YouTube (Opsional)</label>
            <input
              name="youtubeUrl"
              type="url"
              placeholder="https://www.youtube.com/watch?v=... atau https://youtu.be/..."
              className="nb-input"
            />
          </div>

          <div>
            <label className="nb-label">Isi Berita *</label>
            <textarea
              name="content"
              rows={7}
              required
              minLength={50}
              placeholder="Tulis berita lengkap (minimal 50 karakter)..."
              className="nb-input resize-y"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label className="nb-label">Nama Penulis (opsional)</label>
              <input
                name="senderName"
                type="text"
                placeholder="Default: nama Anda"
                className="nb-input"
              />
            </div>
            <div>
              <label className="nb-label">Email Penulis (opsional)</label>
              <input
                name="senderEmail"
                type="email"
                placeholder="Opsional"
                className="nb-input"
              />
            </div>
            <div>
              <label className="nb-label">Gambar Sampul (maks. 2 MB)</label>
              <input
                name="coverImage"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="nb-input file:font-mono-nb file:mr-2 file:rounded file:border-2 file:border-[#121212] file:bg-[#FFC837] file:px-2 file:py-0.5 file:text-xs file:font-bold"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="nb-label">Sosial Media Penulis (opsional)</label>
              <select
                name="senderSocialPlatform"
                defaultValue=""
                className="nb-input"
              >
                <option value="">-- Tidak ditampilkan --</option>
                {SOCIAL_PLATFORMS.map((sp) => (
                  <option key={sp.value} value={sp.value}>
                    {sp.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="nb-label">Username Sosmed (opsional)</label>
              <input
                name="senderSocialHandle"
                type="text"
                placeholder="Contoh: budisantoso"
                className="nb-input"
              />
            </div>
          </div>

          {canPublish && (
            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border-2 border-[#121212] bg-[#F6F1E3] p-3 text-sm font-semibold">
              <input
                type="checkbox"
                name="publishImmediately"
                value="true"
                className="h-4 w-4 accent-[#121212]"
              />
              Publikasikan langsung ke slot card yang dipilih (lewati PENDING)
            </label>
          )}

          <div className="flex justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="nb-btn nb-btn-card"
            >
              BATAL
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="nb-btn nb-btn-lime"
            >
              {isPending ? "MENYIMPAN..." : "SIMPAN ARTIKEL →"}
            </button>
          </div>
        </form>
      )}

      {/* Filter Chips & Search Bar */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-4">
        <div className="nb-scroll-chips">
          {(["PENDING", "PUBLISHED", "REJECTED"] as ArticleStatus[]).map(
            (st) => (
              <Link
                key={st}
                href={`/admin?status=${st}`}
                className={`nb-chip shrink-0 ${
                  activeStatus === st ? "nb-chip-active" : ""
                }`}
              >
                <span>{st}</span>
                <span className="rounded-full bg-[#121212] px-2 py-0.5 text-[11px] text-[#FFFDF7]">
                  {counts[st] ?? 0}
                </span>
              </Link>
            )
          )}
        </div>

        <div className="nb-search-pill w-full md:max-w-xs">
          <UiIcon name="search" className="mr-2 h-4 w-4 text-[#121212]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter judul, kategori, pengirim..."
            aria-label="Filter artikel moderasi"
          />
        </div>
      </div>

      {/* Articles List */}
      {filteredArticles.length === 0 ? (
        <div className="nb-card p-10 text-center">
          <div className="font-display text-xl font-black">
            Tidak Ada Artikel ({activeStatus})
          </div>
          <p className="mt-1 text-sm text-neutral-600">
            {searchQuery
              ? `Tidak ditemukan artikel cocok dengan "${searchQuery}".`
              : `Belum ada artikel pada tab status ${activeStatus}.`}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredArticles.map((article) => {
            const catMeta = getCategoryMeta(article.category);
            const placementMeta = getPlacementMeta(article.placement);
            const isSlotOpen = slotPanel?.articleId === article.id;

            return (
              <div key={article.id} className="nb-card p-4 sm:p-5">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
                    {article.coverImage && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={article.coverImage}
                        alt={article.title}
                        className="h-36 w-full shrink-0 rounded-lg border-[2.5px] border-[#121212] object-cover sm:h-20 sm:w-28"
                      />
                    )}
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`nb-tag ${STATUS_BADGE_BG[article.status]}`}
                        >
                          {article.status}
                        </span>
                        <span className={`nb-tag ${catMeta.tagBg}`}>
                          {catMeta.label}
                        </span>
                        <span className={`nb-tag ${placementMeta.badgeBg}`}>
                          SLOT: {placementMeta.shortLabel}
                        </span>
                        {article.hasVideo && (
                          <span className="nb-tag inline-flex items-center gap-1 bg-[#FF5CA8]">
                            <UiIcon name="play" className="h-3 w-3" />
                            <span>VIDEO</span>
                          </span>
                        )}
                        <span className="font-mono-nb text-xs opacity-75">
                          {article.createdAt}
                        </span>
                      </div>

                      <h3 className="font-display text-lg leading-snug font-bold text-[#121212]">
                        {article.title}
                      </h3>

                      <div className="font-mono-nb flex flex-wrap items-center gap-2 text-xs text-neutral-700">
                        <span>
                          PENGIRIM: <strong>{article.senderName}</strong>
                          {article.senderEmail ? ` (${article.senderEmail})` : ""}
                          {article.senderPhone ? ` · ${article.senderPhone}` : ""}
                          {article.reviewedByName
                            ? ` · REVIEWER: ${article.reviewedByName}`
                            : ""}
                        </span>
                        <AuthorSocialBadge
                          platform={article.senderSocialPlatform}
                          handle={article.senderSocialHandle}
                          compact
                        />
                        <span className="inline-flex items-center gap-2 font-bold">
                          <span className="inline-flex items-center gap-1">
                            <UiIcon name="eye" className="h-3.5 w-3.5" />
                            {article.viewCount}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <UiIcon name="share" className="h-3 w-3" />
                            {article.shareCount}
                          </span>
                        </span>
                      </div>

                      {article.rejectNote && (
                        <div className="mt-2 rounded-lg border-2 border-[#121212] bg-[#FFC837] px-3 py-2 text-xs font-semibold text-[#121212]">
                          <span className="font-mono-nb font-bold uppercase">
                            Catatan Penolakan:
                          </span>{" "}
                          {article.rejectNote}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {article.status === "PUBLISHED" && (
                      <Link
                        href={`/berita/${article.slug}`}
                        target="_blank"
                        className="nb-btn nb-btn-card px-3 py-1.5 text-xs"
                      >
                        LIHAT ↗
                      </Link>
                    )}

                    {canPublish && article.status !== "PUBLISHED" && (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => openSlotPanel(article, "publish")}
                        className="nb-btn nb-btn-lime px-3 py-1.5 text-xs"
                      >
                        <UiIcon name="check" className="h-3.5 w-3.5" />
                        <span>ACC &amp; PILIH SLOT</span>
                      </button>
                    )}

                    {canEdit && article.status === "PUBLISHED" && (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => openSlotPanel(article, "slot")}
                        className="nb-btn nb-btn-amber px-3 py-1.5 text-xs"
                      >
                        PINDAH SLOT / KATEGORI
                      </button>
                    )}

                    {canReject && article.status !== "REJECTED" && (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => {
                          setSlotPanel(null);
                          setRejectingId(
                            rejectingId === article.id ? null : article.id
                          );
                          setRejectNote(article.rejectNote || "");
                        }}
                        className="nb-btn nb-btn-amber px-3 py-1.5 text-xs"
                      >
                        <UiIcon name="close" className="h-3.5 w-3.5" />
                        <span>REJECT</span>
                      </button>
                    )}

                    {canEdit && (
                      <Link
                        href={`/admin/articles/${article.id}/edit`}
                        className="nb-btn nb-btn-cyan px-3 py-1.5 text-xs"
                      >
                        EDIT
                      </Link>
                    )}

                    {canDelete && (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleDelete(article.id, article.title)}
                        className="nb-btn nb-btn-pink px-3 py-1.5 text-xs"
                      >
                        HAPUS
                      </button>
                    )}
                  </div>
                </div>

                {/* Inline Publish / Slot Placement Panel */}
                {isSlotOpen && slotPanel && (
                  <div className="mt-4 space-y-4 rounded-xl border-[2.5px] border-[#121212] bg-[#F6F1E3] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono-nb text-xs font-bold uppercase">
                        {slotPanel.mode === "publish"
                          ? "Tentukan Kategori & Posisi Card sebelum Publish:"
                          : "Ubah Kategori & Posisi Card di Beranda:"}
                      </span>
                      <span className="font-mono-nb text-[11px] text-neutral-700">
                        * Jika memilih Sorotan Utama, Sorotan Utama lama otomatis
                        turun ke Grid Reguler.
                      </span>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="nb-label">Kategori Rubrik</label>
                        <select
                          value={slotPanel.category}
                          onChange={(e) =>
                            setSlotPanel({
                              ...slotPanel,
                              category: e.target.value as ArticleCategory,
                            })
                          }
                          className="nb-input bg-[#FFFDF7]"
                        >
                          {ARTICLE_CATEGORIES.map((cat) => (
                            <option key={cat.value} value={cat.value}>
                              {cat.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="nb-label">Posisi Card Beranda</label>
                        <select
                          value={slotPanel.placement}
                          onChange={(e) =>
                            setSlotPanel({
                              ...slotPanel,
                              placement: e.target.value as ArticlePlacement,
                            })
                          }
                          className="nb-input bg-[#FFFDF7]"
                        >
                          {ARTICLE_PLACEMENTS.map((p) => (
                            <option key={p.value} value={p.value}>
                              {p.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setSlotPanel(null)}
                        className="nb-btn nb-btn-card px-3 py-1.5 text-xs"
                      >
                        BATAL
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={handleConfirmSlotPanel}
                        className="nb-btn nb-btn-lime px-4 py-1.5 text-xs"
                      >
                        {isPending
                          ? "MEMPROSES..."
                          : slotPanel.mode === "publish"
                            ? "KONFIRMASI ACC & PUBLISH →"
                            : "SIMPAN POSISI CARD →"}
                      </button>
                    </div>
                  </div>
                )}

                {/* Inline Reject Panel */}
                {rejectingId === article.id && (
                  <div className="mt-4 space-y-3 border-t-2 border-dashed border-[#121212] pt-4">
                    <label className="nb-label">
                      Catatan Penolakan (wajib, min. 5 karakter)
                    </label>
                    <textarea
                      rows={2}
                      value={rejectNote}
                      onChange={(e) => setRejectNote(e.target.value)}
                      placeholder="Jelaskan alasan penolakan untuk arsip audit..."
                      className="nb-input"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setRejectingId(null)}
                        className="nb-btn nb-btn-card px-3 py-1.5 text-xs"
                      >
                        BATAL
                      </button>
                      <button
                        type="button"
                        disabled={isPending || rejectNote.trim().length < 5}
                        onClick={() => handleRejectSubmit(article.id)}
                        className="nb-btn nb-btn-pink px-3 py-1.5 text-xs"
                      >
                        KONFIRMASI TOLAK
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
