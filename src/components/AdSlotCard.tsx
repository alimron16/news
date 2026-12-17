"use client";

import type { AdBannerDTO } from "@/repositories/ad.repository";

interface AdSlotCardProps {
  ad: AdBannerDTO;
}

function buildSandboxedAdHtml(scriptCode: string): string {
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<style>
  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #FFFDF7;
    font-family: system-ui, sans-serif;
  }
  img, iframe { max-width: 100%; height: auto; }
</style>
</head>
<body>${scriptCode}</body>
</html>`;
}

export function AdSlotCard({ ad }: AdSlotCardProps) {
  return (
    <aside
      aria-label={`Iklan: ${ad.title}`}
      className="nb-card flex flex-1 flex-col justify-between overflow-hidden p-4"
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span className="nb-tag bg-[#F6F1E3] text-[10px]">IKLAN</span>
        <span className="font-mono-nb truncate text-[11px] font-bold opacity-75">
          {ad.title}
        </span>
      </div>

      {ad.type === "IMAGE" && ad.imageUrl ? (
        ad.targetUrl ? (
          <a
            href={ad.targetUrl}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="block flex-1 overflow-hidden rounded-[10px] border-[2.5px] border-[#121212] bg-[#E8E2D2]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ad.imageUrl}
              alt={ad.title}
              className="h-44 w-full object-cover transition-transform duration-300 hover:scale-[1.03]"
            />
          </a>
        ) : (
          <div className="flex-1 overflow-hidden rounded-[10px] border-[2.5px] border-[#121212] bg-[#E8E2D2]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ad.imageUrl}
              alt={ad.title}
              className="h-44 w-full object-cover"
            />
          </div>
        )
      ) : ad.type === "SCRIPT" && ad.scriptCode ? (
        <div className="flex-1 overflow-hidden rounded-[10px] border-[2.5px] border-[#121212] bg-[#FFFDF7]">
          <iframe
            title={`Iklan: ${ad.title}`}
            srcDoc={buildSandboxedAdHtml(ad.scriptCode)}
            sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-44 w-full border-0"
          />
        </div>
      ) : null}
    </aside>
  );
}
