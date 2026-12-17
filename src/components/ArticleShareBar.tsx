"use client";

import { useEffect, useRef, useState } from "react";

interface ArticleShareBarProps {
  articleId: string;
  slug: string;
  title: string;
  initialViews: number;
  initialShares: number;
  trackViewOnMount?: boolean;
  onStatsChange?: (stats: { viewCount: number; shareCount: number }) => void;
}

export function ArticleShareBar({
  articleId,
  slug,
  title,
  initialViews,
  initialShares,
  trackViewOnMount = true,
  onStatsChange,
}: ArticleShareBarProps) {
  const [views, setViews] = useState(initialViews);
  const [shares, setShares] = useState(initialShares);
  const [statusLabel, setStatusLabel] = useState<string | null>(null);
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

  async function handleNativeShare() {
    const url = getArticleUrl();

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url });
        recordShare();
        return;
      } catch (error) {
        // User cancelled native share sheet -> do not count as shared
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
      }
    }

    // Graceful fallback on desktop browsers without Web Share API
    try {
      await navigator.clipboard?.writeText(url);
      recordShare();
      setStatusLabel("✓ LINK DISALIN");
      setTimeout(() => setStatusLabel(null), 2000);
    } catch {
      recordShare();
    }
  }

  return (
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

      {/* Single Native Device Share Button */}
      <button
        type="button"
        onClick={handleNativeShare}
        className="nb-btn nb-btn-lime min-h-[36px] px-4 py-1.5 text-xs"
      >
        <span>{statusLabel ?? "↗ BAGIKAN"}</span>
      </button>
    </div>
  );
}
