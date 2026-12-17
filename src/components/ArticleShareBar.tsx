"use client";

import { useEffect, useRef, useState } from "react";
import { UiIcon } from "@/components/UiIcon";
import {
  generateShareCardBlob,
  type ShareCardFormat,
} from "@/lib/share-card";

interface ArticleShareBarProps {
  articleId: string;
  slug: string;
  title: string;
  excerpt?: string;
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
  excerpt = "",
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
  const [menuOpen, setMenuOpen] = useState(false);
  const [busyFormat, setBusyFormat] = useState<ShareCardFormat | null>(null);
  const [statusLabel, setStatusLabel] = useState<string | null>(null);
  const trackedRef = useRef<string | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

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

  // Close popover on outside click or Escape (without closing parent reader modal)
  useEffect(() => {
    if (!menuOpen) return;

    function onPointerDown(e: MouseEvent) {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    }

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.stopPropagation();
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, [menuOpen]);

  function getArticleUrl(): string {
    if (typeof window === "undefined") return `/berita/${slug}`;
    return `${window.location.origin}/berita/${slug}`;
  }

  function showStatus(msg: string) {
    setStatusLabel(msg);
    setTimeout(() => {
      setStatusLabel((prev) => (prev === msg ? null : prev));
    }, 2600);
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

  function handleShareWhatsApp() {
    const url = getArticleUrl();
    const text = `${title}\n${url}`;
    const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
    recordShare();
    setMenuOpen(false);
  }

  async function handleCopyLink() {
    const url = getArticleUrl();
    try {
      await navigator.clipboard?.writeText(url);
      recordShare();
      showStatus("LINK DISALIN");
    } catch {
      showStatus("GAGAL SALIN");
    }
    setMenuOpen(false);
  }

  async function handleOneClickVisualShare(format: ShareCardFormat) {
    if (busyFormat) return;
    setBusyFormat(format);

    const url = getArticleUrl();
    const caption =
      format === "STORY"
        ? url
        : `${title}\n\nBaca selengkapnya di WARTA GARDU:\n${url}`;

    // Best-effort auto-copy link/caption so user can paste immediately into IG Link Sticker / caption
    try {
      await navigator.clipboard?.writeText(caption);
    } catch {
      // Non-blocking
    }

    try {
      const { blob, filename } = await generateShareCardBlob({
        title,
        excerpt,
        categoryLabel,
        categoryAccentHex,
        senderName,
        publishedAtLabel,
        coverImageUrl: coverImage,
        articleUrl: url,
        format,
      });

      const file = new File([blob], filename, { type: "image/png" });

      if (
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] })
      ) {
        try {
          await navigator.share({
            files: [file],
            title,
            text: caption,
          });
          recordShare();
          showStatus(
            format === "STORY" ? "STORY DIBAGIKAN" : "POST DIBAGIKAN"
          );
          setMenuOpen(false);
          return;
        } catch (error) {
          if (error instanceof DOMException && error.name === "AbortError") {
            return;
          }
        }
      }

      // Desktop / unsupported browser fallback: instant PNG download + link already copied
      triggerDownload(blob, filename);
      recordShare();
      showStatus(
        format === "STORY"
          ? "STORY DIUNDUH + LINK DISALIN"
          : "POST DIUNDUH + CAPTION DISALIN"
      );
      setMenuOpen(false);
    } catch {
      showStatus("GAGAL BUAT GAMBAR");
    } finally {
      setBusyFormat(null);
    }
  }

  async function handleNativeShare() {
    const url = getArticleUrl();
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function"
    ) {
      try {
        await navigator.share({ title, url });
        recordShare();
        setMenuOpen(false);
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
      }
    }
    await handleCopyLink();
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-[2.5px] border-[#121212] bg-[#F6F1E3] p-3.5">
      {/* Stats Counter */}
      <div className="font-mono-nb flex flex-wrap items-center gap-2 text-xs font-bold text-[#121212]">
        <span className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#121212] bg-[#FFFDF7] px-2.5 py-1">
          <UiIcon name="eye" className="h-3.5 w-3.5" />
          <span>{views.toLocaleString("id-ID")} DILIHAT</span>
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#121212] bg-[#FFC837] px-2.5 py-1">
          <UiIcon name="share" className="h-3.5 w-3.5" />
          <span>{shares.toLocaleString("id-ID")} DIBAGIKAN</span>
        </span>
      </div>

      {/* Compact 1-Click Share Trigger & Popover */}
      <div ref={menuContainerRef} className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          className="nb-btn nb-btn-lime min-h-[36px] px-4 py-1.5 text-xs"
        >
          <UiIcon
            name={statusLabel ? "check" : "share"}
            className="h-3.5 w-3.5"
          />
          <span>{statusLabel ?? "BAGIKAN"}</span>
        </button>

        {menuOpen && (
          <div
            role="menu"
            aria-label="Pilihan bagikan berita"
            className="absolute right-0 z-30 mt-2 w-60 rounded-xl border-[2.5px] border-[#121212] bg-[#FFFDF7] p-2 shadow-[5px_5px_0px_#121212]"
          >
            <button
              type="button"
              role="menuitem"
              onClick={handleShareWhatsApp}
              className="flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-bold text-[#121212] transition hover:bg-[#B8F227]"
            >
              <span className="inline-flex items-center gap-2">
                <UiIcon name="whatsapp" className="h-4 w-4" />
                <span>WhatsApp / Status</span>
              </span>
              <span className="font-mono-nb text-[10px] opacity-70">LINK</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={handleCopyLink}
              className="flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-bold text-[#121212] transition hover:bg-[#FFC837]"
            >
              <span className="inline-flex items-center gap-2">
                <UiIcon name="link" className="h-4 w-4" />
                <span>Salin Link</span>
              </span>
              <span className="font-mono-nb text-[10px] opacity-70">COPY</span>
            </button>

            <div className="my-1 border-t-2 border-dashed border-[#121212]/25" />

            <button
              type="button"
              role="menuitem"
              disabled={busyFormat !== null}
              onClick={() => handleOneClickVisualShare("STORY")}
              className="flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-bold text-[#121212] transition hover:bg-[#FF85B3] disabled:opacity-50"
            >
              <span className="inline-flex items-center gap-2">
                <UiIcon
                  name={busyFormat === "STORY" ? "loader" : "smartphone"}
                  className="h-4 w-4"
                />
                <span>
                  {busyFormat === "STORY"
                    ? "Menyiapkan Story..."
                    : "IG / TikTok Story"}
                </span>
              </span>
              <span className="font-mono-nb text-[10px] opacity-70">9:16</span>
            </button>

            <button
              type="button"
              role="menuitem"
              disabled={busyFormat !== null}
              onClick={() => handleOneClickVisualShare("FEED")}
              className="flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-bold text-[#121212] transition hover:bg-[#2CEAA3] disabled:opacity-50"
            >
              <span className="inline-flex items-center gap-2">
                <UiIcon
                  name={busyFormat === "FEED" ? "loader" : "image"}
                  className="h-4 w-4"
                />
                <span>
                  {busyFormat === "FEED"
                    ? "Menyiapkan Post..."
                    : "IG / TikTok Post"}
                </span>
              </span>
              <span className="font-mono-nb text-[10px] opacity-70">4:5</span>
            </button>

            <div className="my-1 border-t-2 border-dashed border-[#121212]/25" />

            <button
              type="button"
              role="menuitem"
              onClick={handleNativeShare}
              className="flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-bold text-[#121212] transition hover:bg-[#F6F1E3]"
            >
              <span className="inline-flex items-center gap-2">
                <UiIcon name="share" className="h-4 w-4" />
                <span>Lainnya (X / Telegram)</span>
              </span>
              <span className="font-mono-nb text-[10px] opacity-70">APP</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
