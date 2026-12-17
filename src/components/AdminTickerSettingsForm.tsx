"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { updateSiteSettingsAction } from "@/actions/settings.actions";
import { UiIcon } from "@/components/UiIcon";
import type { SiteSettingsDTO } from "@/repositories/settings.repository";

interface AdminTickerSettingsFormProps {
  initialSettings: SiteSettingsDTO;
  sampleAutoText: string;
}

const STYLE_PRESETS: ReadonlyArray<{
  name: string;
  bg: string;
  text: string;
}> = [
  { name: "Hitam / Lime (Klasik)", bg: "#121212", text: "#B8F227" },
  { name: "Pink / Tinta", bg: "#FF5CA8", text: "#121212" },
  { name: "Amber / Tinta", bg: "#FFC837", text: "#121212" },
  { name: "Cyan / Tinta", bg: "#2CEAA3", text: "#121212" },
  { name: "Violet / Putih", bg: "#9B72FF", text: "#FFFDF7" },
  { name: "Hitam / Amber", bg: "#121212", text: "#FFC837" },
];

export function AdminTickerSettingsForm({
  initialSettings,
  sampleAutoText,
}: AdminTickerSettingsFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [tickerEnabled, setTickerEnabled] = useState(
    initialSettings.tickerEnabled
  );
  const [tickerMode, setTickerMode] = useState<"AUTO" | "CUSTOM">(
    initialSettings.tickerMode
  );
  const [tickerText, setTickerText] = useState(
    initialSettings.tickerText ?? ""
  );
  const [tickerBgColor, setTickerBgColor] = useState(
    initialSettings.tickerBgColor
  );
  const [tickerTextColor, setTickerTextColor] = useState(
    initialSettings.tickerTextColor
  );
  const [tickerSpeedSec, setTickerSpeedSec] = useState(
    initialSettings.tickerSpeedSec
  );

  const previewText =
    tickerMode === "CUSTOM" && tickerText.trim().length > 0
      ? tickerText.trim()
      : sampleAutoText;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    const formData = new FormData();
    formData.set("tickerEnabled", tickerEnabled ? "true" : "false");
    formData.set("tickerMode", tickerMode);
    formData.set("tickerText", tickerText);
    formData.set("tickerBgColor", tickerBgColor);
    formData.set("tickerTextColor", tickerTextColor);
    formData.set("tickerSpeedSec", String(tickerSpeedSec));

    startTransition(async () => {
      const res = await updateSiteSettingsAction(formData);
      if (res.ok) {
        setFeedback({
          type: "success",
          text: res.message || "Pengaturan berhasil disimpan.",
        });
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          text: res.error || "Gagal menyimpan pengaturan.",
        });
      }
    });
  }

  return (
    <div className="space-y-6">
      {/* Live Preview Box */}
      <div className="nb-card overflow-hidden">
        <div className="font-mono-nb flex items-center justify-between border-b-[3px] border-[#121212] bg-[#FFC837] px-4 py-2 text-xs font-bold">
          <span>LIVE PREVIEW RUNNING TEXT</span>
          <span>
            {tickerEnabled
              ? `AKTIF · ${tickerMode} · ${tickerSpeedSec}s`
              : "NONAKTIF (TERSEMBUNYI DI PUBLIK)"}
          </span>
        </div>

        {tickerEnabled ? (
          <div
            className="nb-ticker-wrap border-b-0"
            style={{
              backgroundColor: tickerBgColor,
              color: tickerTextColor,
            }}
          >
            <div
              className="nb-ticker-track"
              style={{ animationDuration: `${tickerSpeedSec}s` }}
            >
              {previewText}
            </div>
          </div>
        ) : (
          <div className="font-mono-nb bg-[#F6F1E3] px-4 py-5 text-center text-xs font-bold text-neutral-600">
            Running text sedang dinonaktifkan dan tidak akan tampil di portal
            publik.
          </div>
        )}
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

      {/* Settings Form */}
      <form onSubmit={handleSubmit} className="nb-card space-y-6 p-6">
        {/* Enable Toggle */}
        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border-[2.5px] border-[#121212] bg-[#F6F1E3] p-4">
          <div>
            <div className="font-mono-nb text-sm font-bold">
              Tampilkan Running Text di Atas Website
            </div>
            <div className="text-xs text-neutral-700">
              Matikan jika ingin menyembunyikan bar teks berjalan di halaman
              publik.
            </div>
          </div>
          <input
            type="checkbox"
            checked={tickerEnabled}
            onChange={(e) => setTickerEnabled(e.target.checked)}
            className="h-5 w-5 accent-[#121212]"
          />
        </label>

        {/* Source Mode */}
        <div className="space-y-2.5">
          <div className="nb-label">Sumber Kalimat Running Text</div>
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setTickerMode("AUTO")}
              className={`cursor-pointer rounded-xl border-[2.5px] border-[#121212] p-4 text-left transition-all ${
                tickerMode === "AUTO"
                  ? "bg-[#B8F227] shadow-[4px_4px_0px_#121212]"
                  : "bg-[#FFFDF7] hover:bg-[#F6F1E3]"
              }`}
            >
              <div className="font-mono-nb inline-flex items-center gap-1.5 text-xs font-bold">
                <UiIcon name="zap" className="h-3.5 w-3.5" />
                <span>OTOMATIS (AUTO)</span>
              </div>
              <p className="mt-1 text-xs text-neutral-800">
                Otomatis mengambil 6 judul berita terpublikasi terbaru.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setTickerMode("CUSTOM")}
              className={`cursor-pointer rounded-xl border-[2.5px] border-[#121212] p-4 text-left transition-all ${
                tickerMode === "CUSTOM"
                  ? "bg-[#B8F227] shadow-[4px_4px_0px_#121212]"
                  : "bg-[#FFFDF7] hover:bg-[#F6F1E3]"
              }`}
            >
              <div className="font-mono-nb inline-flex items-center gap-1.5 text-xs font-bold">
                <UiIcon name="edit" className="h-3.5 w-3.5" />
                <span>KALIMAT CUSTOM</span>
              </div>
              <p className="mt-1 text-xs text-neutral-800">
                Tulis sendiri pengumuman, breaking news, atau info khusus
                redaksi.
              </p>
            </button>
          </div>
        </div>

        {/* Custom Textarea */}
        <div>
          <label htmlFor="tickerText" className="nb-label">
            Kalimat Custom Running Text (Maks. 600 karakter)
          </label>
          <textarea
            id="tickerText"
            rows={3}
            maxLength={600}
            value={tickerText}
            onChange={(e) => setTickerText(e.target.value)}
            placeholder="Contoh: BREAKING GARDU: Kirim liputan warga langsung tanpa login • Edisi Khusus Akhir Pekan •"
            className="nb-input resize-y"
          />
          <p className="font-mono-nb mt-1 text-[11px] text-neutral-600">
            {tickerText.length}/600 karakter · Gunakan pemisah <code>•</code>{" "}
            antar kalimat agar rapi.
          </p>
        </div>

        {/* Style Presets */}
        <div className="space-y-2.5">
          <div className="nb-label">Preset Style Cepat</div>
          <div className="flex flex-wrap gap-2">
            {STYLE_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => {
                  setTickerBgColor(preset.bg);
                  setTickerTextColor(preset.text);
                }}
                className="font-mono-nb cursor-pointer rounded-lg border-2 border-[#121212] px-3 py-1.5 text-xs font-bold shadow-[2px_2px_0px_#121212] transition-transform hover:-translate-y-0.5"
                style={{ backgroundColor: preset.bg, color: preset.text }}
              >
                {preset.name}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Colors & Speed */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="tickerBgColor" className="nb-label">
              Warna Background
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={tickerBgColor}
                onChange={(e) => setTickerBgColor(e.target.value.toUpperCase())}
                className="h-10 w-12 cursor-pointer rounded-lg border-2 border-[#121212] bg-transparent p-0.5"
              />
              <input
                id="tickerBgColor"
                type="text"
                value={tickerBgColor}
                onChange={(e) => setTickerBgColor(e.target.value)}
                pattern="^#[0-9A-Fa-f]{6}$"
                className="nb-input font-mono-nb text-xs uppercase"
              />
            </div>
          </div>

          <div>
            <label htmlFor="tickerTextColor" className="nb-label">
              Warna Teks
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={tickerTextColor}
                onChange={(e) =>
                  setTickerTextColor(e.target.value.toUpperCase())
                }
                className="h-10 w-12 cursor-pointer rounded-lg border-2 border-[#121212] bg-transparent p-0.5"
              />
              <input
                id="tickerTextColor"
                type="text"
                value={tickerTextColor}
                onChange={(e) => setTickerTextColor(e.target.value)}
                pattern="^#[0-9A-Fa-f]{6}$"
                className="nb-input font-mono-nb text-xs uppercase"
              />
            </div>
          </div>

          <div>
            <label htmlFor="tickerSpeedSec" className="nb-label">
              Kecepatan Scroll ({tickerSpeedSec} detik)
            </label>
            <input
              id="tickerSpeedSec"
              type="range"
              min={10}
              max={60}
              step={2}
              value={tickerSpeedSec}
              onChange={(e) => setTickerSpeedSec(Number(e.target.value))}
              className="mt-2.5 w-full accent-[#121212]"
            />
            <div className="font-mono-nb flex justify-between text-[10px] text-neutral-600">
              <span>10s (Cepat)</span>
              <span>30s</span>
              <span>60s (Santai)</span>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={isPending}
            className="nb-btn nb-btn-lime px-6 py-2.5 text-sm"
          >
            {isPending ? "MENYIMPAN..." : "SIMPAN PENGATURAN RUNNING TEXT →"}
          </button>
        </div>
      </form>
    </div>
  );
}
