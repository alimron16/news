"use client";

import { useEffect, useRef, useState } from "react";
import { SocialIcon } from "@/components/SocialIcon";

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
  const [copied, setCopied] = useState(false);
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

  function handleShareWhatsApp() {
    const url = getArticleUrl();
    recordShare();
    window.open(
      `https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  function handleShareX() {
    const url = getArticleUrl();
    recordShare();
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  function handleShareFacebook() {
    const url = getArticleUrl();
    recordShare();
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  function handleCopyLink() {
    const url = getArticleUrl();
    recordShare();
    navigator.clipboard?.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border-[2.5px] border-[#121212] bg-[#F6F1E3] p-3.5 sm:flex-row sm:items-center sm:justify-between">
      {/* Stats Counter */}
      <div className="font-mono-nb flex flex-wrap items-center gap-2 text-xs font-bold text-[#121212]">
        <span className="rounded-lg border-2 border-[#121212] bg-[#FFFDF7] px-2.5 py-1">
          👁 {views.toLocaleString("id-ID")} DILIHAT
        </span>
        <span className="rounded-lg border-2 border-[#121212] bg-[#FFC837] px-2.5 py-1">
          ↗ {shares.toLocaleString("id-ID")} DIBAGIKAN
        </span>
      </div>

      {/* Share Buttons */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono-nb text-[11px] font-bold uppercase text-neutral-700">
          BAGIKAN:
        </span>
        <button
          type="button"
          onClick={handleShareWhatsApp}
          className="nb-btn nb-btn-lime min-h-[34px] px-2.5 py-1 text-xs"
        >
          WhatsApp
        </button>
        <button
          type="button"
          onClick={handleShareX}
          className="nb-btn nb-btn-card min-h-[34px] px-2.5 py-1 text-xs"
        >
          <SocialIcon platform="X" className="h-3 w-3" />
          <span>X</span>
        </button>
        <button
          type="button"
          onClick={handleShareFacebook}
          className="nb-btn nb-btn-cyan min-h-[34px] px-2.5 py-1 text-xs"
        >
          <SocialIcon platform="FACEBOOK" className="h-3 w-3" />
          <span>FB</span>
        </button>
        <button
          type="button"
          onClick={handleCopyLink}
          className="nb-btn nb-btn-amber min-h-[34px] px-2.5 py-1 text-xs"
        >
          {copied ? "✓ DISALIN" : "SALIN LINK"}
        </button>
      </div>
    </div>
  );
}
