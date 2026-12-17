"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { UiIcon } from "@/components/UiIcon";
import { ARTICLE_CATEGORIES } from "@/lib/article-meta";
import type { SiteSettingsDTO } from "@/repositories/settings.repository";

interface PublicHeaderProps {
  tickerHeadlines: string[];
  tickerSettings: SiteSettingsDTO;
  editionDate: string;
}

export function PublicHeader({
  tickerHeadlines,
  tickerSettings,
  editionDate,
}: PublicHeaderProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setDrawerOpen(false);
    }
    if (drawerOpen) {
      window.addEventListener("keydown", onKeyDown);
      return () => window.removeEventListener("keydown", onKeyDown);
    }
  }, [drawerOpen]);

  const autoText =
    tickerHeadlines.length > 0
      ? tickerHeadlines.map((t) => `BREAKING: ${t}`).join("  •  ") + "  •  "
      : "BREAKING GARDU: Kirim berita terverifikasi langsung dari warga tanpa perlu login • Moderasi transparan oleh tim redaksi •";

  const tickerText =
    tickerSettings.tickerMode === "CUSTOM" &&
    tickerSettings.tickerText &&
    tickerSettings.tickerText.trim().length > 0
      ? tickerSettings.tickerText.trim()
      : autoText;

  return (
    <>
      {/* Running Headline Ticker */}
      {tickerSettings.tickerEnabled && (
        <div
          className="nb-ticker-wrap"
          aria-label="Berita berjalan"
          style={{
            backgroundColor: tickerSettings.tickerBgColor,
            color: tickerSettings.tickerTextColor,
          }}
        >
          <div
            className="nb-ticker-track"
            style={{ animationDuration: `${tickerSettings.tickerSpeedSec}s` }}
          >
            {tickerText}
          </div>
        </div>
      )}

      {/* Sticky Topbar */}
      <header className="nb-topbar">
        <div className="mx-auto flex max-w-[1180px] items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
          <Link
            href="/"
            className="font-display flex shrink-0 items-center gap-1.5 text-xl font-black tracking-tight text-[#121212] sm:gap-2 sm:text-[1.75rem]"
          >
            <span>WARTA</span>
            <span className="nb-logo-pill">GARDU</span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <Link href="/kirim-berita" className="nb-btn nb-btn-lime">
              <UiIcon name="plus" className="h-4 w-4" />
              <span className="hidden sm:inline">KIRIM BERITA</span>
              <span className="sm:hidden">KIRIM</span>
            </Link>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka menu navigasi"
              className="nb-btn nb-btn-amber"
            >
              <UiIcon name="menu" className="h-4 w-4" />
              <span className="hidden xs:inline sm:inline">MENU</span>
            </button>
          </div>
        </div>
      </header>

      {/* Drawer Backdrop */}
      <div
        onClick={() => setDrawerOpen(false)}
        aria-hidden={!drawerOpen}
        className={`fixed inset-0 z-50 bg-[#121212]/55 backdrop-blur-[2px] transition-opacity duration-200 ${
          drawerOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
      />

      {/* Cyan Side Drawer */}
      <aside
        aria-label="Menu navigasi portal"
        className={`nb-drawer fixed top-0 bottom-0 left-0 z-50 flex w-[min(320px,86vw)] flex-col justify-between overflow-y-auto p-5 transition-transform duration-200 ease-out ${
          drawerOpen ? "translate-x-0" : "-translate-x-[108%]"
        }`}
      >
        <div>
          <div className="mb-5 flex items-center justify-between border-b-[3px] border-[#121212] pb-3.5">
            <div className="font-display -rotate-2 rounded-lg border-[2.5px] border-[#121212] bg-[#FFFDF7] px-2.5 py-1 text-xl font-black">
              NAVIGASI
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Tutup menu"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border-[2.5px] border-[#121212] bg-[#FF5CA8] text-lg font-bold shadow-[3px_3px_0px_#121212]"
            >
              <UiIcon name="close" className="h-4 w-4" />
            </button>
          </div>

          <ul className="flex flex-col gap-3">
            <li>
              <Link
                href="/"
                onClick={() => setDrawerOpen(false)}
                className={`nb-drawer-item ${
                  pathname === "/" ? "nb-drawer-item-active" : ""
                }`}
              >
                <span>Beranda Berita</span>
                <span className="font-mono-nb rounded-full bg-[#121212] px-2.5 py-0.5 text-[0.72rem] text-[#FFFDF7]">
                  HOME
                </span>
              </Link>
            </li>

            {/* Expandable Category Accordion */}
            <li>
              <button
                type="button"
                onClick={() => setCategoryMenuOpen((prev) => !prev)}
                aria-expanded={categoryMenuOpen}
                aria-controls="sidebar-category-submenu"
                className={`nb-drawer-item w-full cursor-pointer text-left ${
                  categoryMenuOpen ? "bg-[#FFC837]" : ""
                }`}
              >
                <span>Kategori Berita</span>
                <span className="font-mono-nb inline-flex items-center gap-1 rounded-full bg-[#121212] px-2.5 py-0.5 text-[0.72rem] text-[#FFFDF7]">
                  <span>{ARTICLE_CATEGORIES.length}</span>
                  <span
                    className={`inline-flex transition-transform duration-150 ${
                      categoryMenuOpen ? "rotate-180" : ""
                    }`}
                  >
                    <UiIcon name="chevronDown" className="h-3.5 w-3.5" />
                  </span>
                </span>
              </button>

              {categoryMenuOpen && (
                <ul
                  id="sidebar-category-submenu"
                  className="mt-2 ml-2 space-y-1.5 rounded-xl border-[2.5px] border-[#121212] bg-[#FFFDF7] p-2.5 shadow-[3px_3px_0px_#121212]"
                >
                  <li>
                    <Link
                      href="/"
                      onClick={() => {
                        setCategoryMenuOpen(false);
                        setDrawerOpen(false);
                      }}
                      className="flex items-center justify-between rounded-lg border-2 border-transparent px-2.5 py-2 text-sm font-bold text-[#121212] transition hover:border-[#121212] hover:bg-[#FFC837]"
                    >
                      <span className="inline-flex items-center gap-2">
                        <span className="inline-block h-3 w-3 rounded-full border-2 border-[#121212] bg-[#121212]" />
                        <span>Semua Kategori</span>
                      </span>
                      <span className="font-mono-nb text-[10px] opacity-70">
                        ALL
                      </span>
                    </Link>
                  </li>
                  {ARTICLE_CATEGORIES.map((cat) => (
                    <li key={cat.value}>
                      <Link
                        href={`/?kategori=${cat.value}`}
                        onClick={() => {
                          setCategoryMenuOpen(false);
                          setDrawerOpen(false);
                        }}
                        className="flex items-center justify-between rounded-lg border-2 border-transparent px-2.5 py-2 text-sm font-bold text-[#121212] transition hover:border-[#121212] hover:bg-[#F6F1E3]"
                      >
                        <span className="inline-flex items-center gap-2">
                          <span
                            className={`inline-block h-3 w-3 rounded-full border-2 border-[#121212] ${cat.tagBg}`}
                          />
                          <span>{cat.label}</span>
                        </span>
                        <span className="font-mono-nb text-[10px] opacity-70">
                          →
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>

            <li>
              <Link
                href="/kirim-berita"
                onClick={() => setDrawerOpen(false)}
                className={`nb-drawer-item ${
                  pathname.startsWith("/kirim-berita")
                    ? "nb-drawer-item-active"
                    : ""
                }`}
              >
                <span>Kirim Berita Publik</span>
                <span className="font-mono-nb rounded-full bg-[#121212] px-2.5 py-0.5 text-[0.72rem] text-[#FFFDF7]">
                  ＋
                </span>
              </Link>
            </li>
          </ul>
        </div>

        <div className="font-mono-nb mt-6 space-y-1 rounded-xl border-[2.5px] border-[#121212] bg-[#FFFDF7] p-3 text-xs">
          <div>
            <strong>EDISI:</strong> {editionDate}
          </div>
          <div>
            <strong>INFO:</strong> Kiriman publik otomatis masuk antrean
            moderasi redaksi.
          </div>
        </div>
      </aside>
    </>
  );
}
