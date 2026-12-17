"use client";

import type { AdSlot, AdType } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveAdSlotAction } from "@/actions/ad.actions";
import { UiIcon } from "@/components/UiIcon";
import type { AdBannerDTO } from "@/repositories/ad.repository";

interface AdminAdsManagerProps {
  ads: AdBannerDTO[];
}

const SLOT_CONFIGS: ReadonlyArray<{
  slot: AdSlot;
  heading: string;
  subtitle: string;
  accentBg: string;
}> = [
  {
    slot: "HERO_AD_1",
    heading: "Slot Iklan Kanan Atas",
    subtitle: "Mengisi kartu kanan atas di sebelah Sorotan Utama.",
    accentBg: "bg-[#FFC837]",
  },
  {
    slot: "HERO_AD_2",
    heading: "Slot Iklan Kanan Bawah",
    subtitle: "Mengisi kartu kanan bawah di sebelah Sorotan Utama.",
    accentBg: "bg-[#2CEAA3]",
  },
];

function AdSlotEditorCard({
  slot,
  heading,
  subtitle,
  accentBg,
  initial,
}: {
  slot: AdSlot;
  heading: string;
  subtitle: string;
  accentBg: string;
  initial: AdBannerDTO | null;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [isActive, setIsActive] = useState(initial?.isActive ?? false);
  const [type, setType] = useState<AdType>(initial?.type ?? "IMAGE");
  const [title, setTitle] = useState(initial?.title ?? heading);
  const [targetUrl, setTargetUrl] = useState(initial?.targetUrl ?? "");
  const [scriptCode, setScriptCode] = useState(initial?.scriptCode ?? "");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    const formData = new FormData(event.currentTarget);
    formData.set("slot", slot);
    formData.set("isActive", isActive ? "true" : "false");
    formData.set("type", type);
    formData.set("title", title);
    formData.set("targetUrl", targetUrl);
    formData.set("scriptCode", scriptCode);

    startTransition(async () => {
      const res = await saveAdSlotAction(formData);
      if (res.ok) {
        setFeedback({
          type: "success",
          text: res.message || "Slot iklan tersimpan.",
        });
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          text: res.error || "Gagal menyimpan slot iklan.",
        });
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="nb-card overflow-hidden">
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#121212] px-5 py-3.5 ${accentBg}`}
      >
        <div>
          <h2 className="font-display text-xl font-black text-[#121212]">
            {heading}
          </h2>
          <p className="text-xs font-semibold text-[#121212]/80">{subtitle}</p>
        </div>
        <span
          className={`nb-tag ${isActive ? "bg-[#B8F227]" : "bg-[#FFFDF7]"}`}
        >
          {isActive ? "IKLAN AKTIF" : "NONAKTIF (BERITA)"}
        </span>
      </div>

      <div className="space-y-5 p-6">
        {feedback && (
          <div
            className={`font-mono-nb flex items-center gap-2 rounded-lg border-[2.5px] border-[#121212] p-3 text-xs font-bold shadow-[3px_3px_0px_#121212] ${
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

        {/* Active Toggle */}
        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border-[2.5px] border-[#121212] bg-[#F6F1E3] p-3.5">
          <div>
            <div className="font-mono-nb text-xs font-bold uppercase">
              Aktifkan Slot Iklan Ini
            </div>
            <div className="text-xs text-neutral-700">
              Jika nonaktif, posisi ini otomatis diisi kartu berita Sorotan
              Samping agar tidak kosong.
            </div>
          </div>
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-5 w-5 accent-[#121212]"
          />
        </label>

        {/* Ad Type Switcher */}
        <div>
          <div className="nb-label">Mode Iklan</div>
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setType("IMAGE")}
              className={`cursor-pointer rounded-xl border-[2.5px] border-[#121212] p-3.5 text-left transition-all ${
                type === "IMAGE"
                  ? "bg-[#B8F227] shadow-[3px_3px_0px_#121212]"
                  : "bg-[#FFFDF7] hover:bg-[#F6F1E3]"
              }`}
            >
              <div className="font-mono-nb inline-flex items-center gap-1.5 text-xs font-bold">
                <UiIcon name="image" className="h-4 w-4" />
                <span>UPLOAD BANNER MANUAL</span>
              </div>
              <p className="mt-1 text-xs text-neutral-800">
                Upload gambar banner (JPG/PNG/WEBP) + link tujuan sponsor.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setType("SCRIPT")}
              className={`cursor-pointer rounded-xl border-[2.5px] border-[#121212] p-3.5 text-left transition-all ${
                type === "SCRIPT"
                  ? "bg-[#B8F227] shadow-[3px_3px_0px_#121212]"
                  : "bg-[#FFFDF7] hover:bg-[#F6F1E3]"
              }`}
            >
              <div className="font-mono-nb inline-flex items-center gap-1.5 text-xs font-bold">
                <UiIcon name="code" className="h-4 w-4" />
                <span>SCRIPT IKLAN (ADSENSE / HTML)</span>
              </div>
              <p className="mt-1 text-xs text-neutral-800">
                Tempel kode script iklan; dirender aman dalam sandboxed iframe.
              </p>
            </button>
          </div>
        </div>

        {/* Campaign Title */}
        <div>
          <label className="nb-label">Nama Kampanye / Alt Text *</label>
          <input
            type="text"
            required
            minLength={2}
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Promo Kopi Nusantara Desember"
            className="nb-input"
          />
        </div>

        {type === "IMAGE" ? (
          <div className="space-y-4 rounded-xl border-[2.5px] border-[#121212] bg-[#F6F1E3] p-4">
            {initial?.imageUrl && (
              <div className="space-y-2">
                <div className="nb-label mb-0">Preview Banner Saat Ini</div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={initial.imageUrl}
                  alt={title}
                  className="max-h-44 w-full rounded-lg border-[2.5px] border-[#121212] bg-[#FFFDF7] object-cover"
                />
                <label className="flex cursor-pointer items-center gap-2 text-xs font-bold">
                  <input
                    type="checkbox"
                    name="removeImage"
                    value="true"
                    className="h-4 w-4 accent-[#121212]"
                  />
                  Hapus gambar banner saat ini
                </label>
              </div>
            )}

            <div>
              <label className="nb-label">
                Upload Banner Gambar (JPG/PNG/WEBP · Maks. 2 MB)
              </label>
              <input
                name="imageFile"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="nb-input bg-[#FFFDF7] file:font-mono-nb file:mr-2 file:rounded file:border-2 file:border-[#121212] file:bg-[#FFC837] file:px-2.5 file:py-1 file:text-xs file:font-bold"
              />
            </div>

            <div>
              <label className="nb-label">Link Tujuan Klik (Opsional)</label>
              <input
                type="url"
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                placeholder="https://sponsor-anda.com/promo"
                className="nb-input bg-[#FFFDF7]"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-2 rounded-xl border-[2.5px] border-[#121212] bg-[#F6F1E3] p-4">
            <label className="nb-label">
              Kode Script / HTML Iklan (Google AdSense, MGID, dll.)
            </label>
            <textarea
              rows={6}
              value={scriptCode}
              onChange={(e) => setScriptCode(e.target.value)}
              placeholder='<script async src="https://..."></script><ins class="adsbygoogle" ...></ins>'
              className="nb-input font-mono-nb bg-[#FFFDF7] text-xs"
            />
            <p className="font-mono-nb text-[11px] text-neutral-700">
              Keamanan: Script dijalankan di dalam iframe terisolasi (sandboxed
              tanpa <code>allow-same-origin</code>) sehingga tidak dapat
              mengakses cookie/sesi portal.
            </p>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isPending}
            className="nb-btn nb-btn-lime"
          >
            {isPending ? "MENYIMPAN..." : `SIMPAN ${heading.toUpperCase()} →`}
          </button>
        </div>
      </div>
    </form>
  );
}

export function AdminAdsManager({ ads }: AdminAdsManagerProps) {
  const bySlot = new Map<AdSlot, AdBannerDTO>();
  for (const ad of ads) {
    bySlot.set(ad.slot, ad);
  }

  return (
    <div className="space-y-7">
      <div>
        <h1 className="nb-section-title">MANAJEMEN SLOT IKLAN</h1>
        <p className="mt-2 text-sm font-medium text-neutral-700">
          Kelola 2 slot iklan di sebelah kanan Sorotan Utama beranda — mendukung
          upload banner manual maupun script jaringan iklan.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {SLOT_CONFIGS.map((cfg) => (
          <AdSlotEditorCard
            key={cfg.slot}
            slot={cfg.slot}
            heading={cfg.heading}
            subtitle={cfg.subtitle}
            accentBg={cfg.accentBg}
            initial={bySlot.get(cfg.slot) ?? null}
          />
        ))}
      </div>
    </div>
  );
}
