"use client";

import { useEffect, useRef, useState } from "react";
import {
  generateShareCardBlob,
  type ShareCardFormat,
} from "@/lib/share-card";

interface ArticleShareBarProps {
  articleId: string;
  slug: string;
  title: string;
  categoryLabel?: string;
  categoryAccentHex?: string;
  coverImage?: string | null;
  senderName?: string;
  publishedAtLabel?: string;
  initialViews: number;
  initialShares: number;
  trackViewOnMount?: boolean;
  onStatsChange?: (stats: { viewCount: number; shareCount: number }) => void;
}

export function ArticleShareBar({
  articleId,
  slug,
  title,
  categoryLabel = "BERITA",
  categoryAccentHex = "#FFC837",
  coverImage = null,
  senderName = "Redaksi",
  publishedAtLabel = "",
  initialViews,
  initialShares,
  trackViewOnMount = true,
  onStatsChange,
}: ArticleShareBarProps) {
  const [views, setViews] = useState(initialViews);
  const [shares, setShares] = useState(initialShares);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedFormat, setSelectedFormat] =
    useState<ShareCardFormat>("STORY");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [cardBlob, setCardBlob] = useState<Blob | null>(null);
  const [cardFilename, setCardFilename] = useState("warta-gardu-share.png");
  const [generating, setGenerating] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const trackedRef = useRef<string | null>(null);

  useEffect(() => {
    setViews(initialViews);
    setShares(initialShares);
  }, [articleId, initialViews, initialShares]);

  useEffect(() => {
    if (!trackViewOnMount) return;
    if (trackedRef.current === articleId) return;
    trackedRef.current = articleId;

    fetch(`/api/articles/${encodeURIComponent(articleId)}/view`, {
      method: "POST",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { counted?: boolean } | null) => {
        if (data?.counted) {
          setViews((prev) => {
            const next = prev + 1;
            onStatsChange?.({ viewCount: next, shareCount: shares });
            return next;
          });
        }
      })
      .catch(() => {
        // Non-blocking telemetry
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [articleId, trackViewOnMount]);

  function getArticleUrl(): string {
    if (typeof window === "undefined") return `/berita/${slug}`;
    return `${window.location.origin}/berita/${slug}`;
  }

  function getShareCaption(): string {
    const url = getArticleUrl();
    return `${title}\n\nBaca selengkapnya di WARTA GARDU:\n${url}`;
  }

  function showTempFeedback(msg: string) {
    setFeedback(msg);
    setTimeout(() => {
      setFeedback((prev) => (prev === msg ? null : prev));
    }, 3000);
  }

  function recordShare() {
    setShares((prev) => {
      const next = prev + 1;
      onStatsChange?.({ viewCount: views, shareCount: next });
      return next;
    });

    fetch(`/api/articles/${encodeURIComponent(articleId)}/share`, {
      method: "POST",
    }).catch(() => {
      // Non-blocking telemetry
    });
  }

  // Generate preview image whenever share modal is open or format changes
  useEffect(() => {
    if (!modalOpen) return;
    let cancelled = false;
    setGenerating(true);

    generateShareCardBlob({
      title,
      categoryLabel,
      categoryAccentHex,
      senderName,
      publishedAtLabel,
      coverImageUrl: coverImage,
      articleUrl: getArticleUrl(),
      format: selectedFormat,
    })
      .then((res) => {
        if (cancelled) return;
        setCardBlob(res.blob);
        setPreviewUrl(res.dataUrl);
        setCardFilename(res.filename);
      })
      .catch(() => {
        if (!cancelled) {
          setPreviewUrl(null);
          setCardBlob(null);
        }
      })
      .finally(() => {
        if (!cancelled) setGenerating(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalOpen, selectedFormat, articleId, title, coverImage]);

  // Close share modal on Escape without bubbling to parent reader modal
  useEffect(() => {
    if (!modalOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.stopPropagation();
        setModalOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [modalOpen]);

  function triggerDownload(blob: Blob, filename: string) {
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }

  async function handleShareVisualToSocial() {
    if (!cardBlob) return;

    const caption = getShareCaption();
    const file = new File([cardBlob], cardFilename, { type: "image/png" });

    // Best-effort copy caption + link so user can paste immediately in IG/TikTok
    try {
      await navigator.clipboard?.writeText(caption);
    } catch {
      // Clipboard may require direct gesture or HTTPS
    }

    // Web Share API Level 2 (mobile Android/iOS -> Instagram Stories, IG Feed, TikTok)
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function"
    ) {
      const canShareFiles =
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] });

      if (canShareFiles) {
        try {
          await navigator.share({
            files: [file],
            title,
            text: caption,
          });
          recordShare();
          showTempFeedback("✓ BERHASIL DIBAGIKAN!");
          return;
        } catch (error) {
          if (error instanceof DOMException && error.name === "AbortError") {
            return;
          }
        }
      }
    }

    // Fallback (desktop / browser without file share): download PNG + copy caption
    triggerDownload(cardBlob, cardFilename);
    recordShare();
    showTempFeedback(
      "✓ GAMBAR DIUNDUH & CAPTION DISALIN — SIAP UPLOAD KE IG / TIKTOK!"
    );
  }

  async function handleDownloadOnly() {
    if (!cardBlob) return;
    triggerDownload(cardBlob, cardFilename);
    recordShare();
    showTempFeedback("✓ GAMBAR PNG BERHASIL DIUNDUH!");
  }

  async function handleCopyCaptionAndLink() {
    try {
      await navigator.clipboard?.writeText(getShareCaption());
      recordShare();
      showTempFeedback("✓ LINK & CAPTION BERHASIL DISALIN!");
    } catch {
      showTempFeedback("Gagal menyalin otomatis. Salin URL dari browser.");
    }
  }

  async function handleNativeLinkShare() {
    const url = getArticleUrl();
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function"
    ) {
      try {
        await navigator.share({ title, url });
        recordShare();
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
      }
    }
    await handleCopyCaptionAndLink();
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-[2.5px] border-[#121212] bg-[#F6F1E3] p-3.5">
        {/* Stats Counter */}
        <div className="font-mono-nb flex flex-wrap items-center gap-2 text-xs font-bold text-[#121212]">
          <span className="rounded-lg border-2 border-[#121212] bg-[#FFFDF7] px-2.5 py-1">
            👁 {views.toLocaleString("id-ID")} DILIHAT
          </span>
          <span className="rounded-lg border-2 border-[#121212] bg-[#FFC837] px-2.5 py-1">
            ↗ {shares.toLocaleString("id-ID")} DIBAGIKAN
          </span>
        </div>

        {/* Share Trigger Button */}
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="nb-btn nb-btn-lime min-h-[36px] px-4 py-1.5 text-xs"
        >
          <span>↗ BAGIKAN (IG / TIKTOK / LINK)</span>
        </button>
      </div>

      {/* Social Share Card Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Bagikan berita ke media sosial"
          onClick={(e) => {
            e.stopPropagation();
            setModalOpen(false);
          }}
          className="fixed inset-0 z-[60] flex items-end justify-center bg-[#121212]/75 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border-t-[3px] border-[#121212] bg-[#FFFDF7] sm:rounded-2xl sm:border-[3px] sm:shadow-[8px_8px_0px_#121212]"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b-[3px] border-[#121212] bg-[#2CEAA3] px-4 py-3">
              <div className="font-mono-nb text-xs font-bold text-[#121212] sm:text-sm">
                ↗ BAGIKAN KE IG STORY, TIKTOK &amp; FEED
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="nb-btn nb-btn-pink px-3 py-1 text-xs"
              >
                TUTUP [X]
              </button>
            </div>

            {/* Body */}
            <div className="space-y-4 overflow-y-auto p-4 sm:p-5">
              {/* Format Switcher */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedFormat("STORY")}
                  className={`cursor-pointer rounded-xl border-[2.5px] border-[#121212] p-3 text-left transition ${
                    selectedFormat === "STORY"
                      ? "bg-[#FFC837] shadow-[3px_3px_0px_#121212]"
                      : "bg-[#F6F1E3] hover:bg-[#FFFDF7]"
                  }`}
                >
                  <div className="font-mono-nb text-xs font-black text-[#121212]">
                    STORY (9:16)
                  </div>
                  <div className="mt-0.5 text-[11px] font-medium text-neutral-700">
                    IG Story &amp; TikTok Story (1080×1920)
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedFormat("FEED")}
                  className={`cursor-pointer rounded-xl border-[2.5px] border-[#121212] p-3 text-left transition ${
                    selectedFormat === "FEED"
                      ? "bg-[#FFC837] shadow-[3px_3px_0px_#121212]"
                      : "bg-[#F6F1E3] hover:bg-[#FFFDF7]"
                  }`}
                >
                  <div className="font-mono-nb text-xs font-black text-[#121212]">
                    POST FEED (4:5)
                  </div>
                  <div className="mt-0.5 text-[11px] font-medium text-neutral-700">
                    IG Feed &amp; TikTok Post (1080×1350)
                  </div>
                </button>
              </div>

              {/* Preview Box */}
              <div className="flex flex-col items-center justify-center rounded-xl border-[2.5px] border-[#121212] bg-[#F6F1E3] p-4">
                {generating ? (
                  <div className="font-mono-nb py-16 text-xs font-bold text-neutral-700">
                    MENYIAPKAN KARTU VISUAL HD...
                  </div>
                ) : previewUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={previewUrl}
                    alt={`Preview kartu ${selectedFormat}`}
                    className={`rounded-lg border-[2.5px] border-[#121212] shadow-[4px_4px_0px_#121212] ${
                      selectedFormat === "STORY"
                        ? "max-h-[340px] w-auto"
                        : "max-h-[320px] w-auto"
                    }`}
                  />
                ) : (
                  <div className="font-mono-nb py-12 text-xs font-bold text-red-700">
                    Gagal memuat preview kartu. Kamu tetap bisa salin link.
                  </div>
                )}
              </div>

              {feedback && (
                <div className="font-mono-nb rounded-xl border-2 border-[#121212] bg-[#B8F227] px-3.5 py-2 text-center text-xs font-bold text-[#121212]">
                  {feedback}
                </div>
              )}

              {/* Primary Social Share Actions */}
              <div className="grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={generating || !cardBlob}
                  onClick={handleShareVisualToSocial}
                  className="nb-btn nb-btn-pink w-full justify-center py-2.5 text-xs disabled:opacity-50"
                >
                  <span>
                    📲 BAGIKAN KE{" "}
                    {selectedFormat === "STORY"
                      ? "IG / TIKTOK STORY"
                      : "IG / TIKTOK FEED"}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={generating || !cardBlob}
                  onClick={handleDownloadOnly}
                  className="nb-btn nb-btn-amber w-full justify-center py-2.5 text-xs disabled:opacity-50"
                >
                  <span>⬇ UNDUH GAMBAR PNG</span>
                </button>
              </div>

              {/* Secondary Link Actions */}
              <div className="grid grid-cols-2 gap-2.5 border-t-2 border-dashed border-[#121212] pt-3">
                <button
                  type="button"
                  onClick={handleCopyCaptionAndLink}
                  className="nb-btn nb-btn-card w-full justify-center py-2 text-xs"
                >
                  <span>📋 SALIN LINK &amp; CAPTION</span>
                </button>
                <button
                  type="button"
                  onClick={handleNativeLinkShare}
                  className="nb-btn nb-btn-lime w-full justify-center py-2 text-xs"
                >
                  <span>↗ BAGIKAN LINK (WA / LAINNYA)</span>
                </button>
              </div>

              <p className="font-mono-nb text-[11px] leading-relaxed text-neutral-700">
                Tip: Di HP, klik <strong>Bagikan ke IG / TikTok</strong> untuk
                langsung mengirim gambar ke aplikasi Instagram/TikTok (caption
                &amp; link otomatis tersalin untuk ditempel di stiker link /
                caption).
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
