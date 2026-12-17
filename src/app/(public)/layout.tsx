import Link from "next/link";
import { PublicHeader } from "@/components/PublicHeader";
import { ARTICLE_CATEGORIES } from "@/lib/article-meta";
import { articleRepository } from "@/repositories/article.repository";
import { settingsRepository } from "@/repositories/settings.repository";

export default async function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [siteSettings, latest] = await Promise.all([
    settingsRepository.getSiteSettings(),
    articleRepository.findPublishedList(6).catch(() => []),
  ]);
  const tickerHeadlines = latest.map((item) => item.title);

  const editionDate = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader
        tickerHeadlines={tickerHeadlines}
        tickerSettings={siteSettings}
        editionDate={editionDate}
      />

      <main className="mx-auto w-full max-w-[1180px] flex-1 px-4 pt-6 pb-16">
        {children}
      </main>

      <footer className="mt-auto border-t-[3px] border-[#121212] bg-[#FFFDF7]">
        <div className="mx-auto max-w-[1180px] px-4 py-10">
          <div className="grid gap-8 md:grid-cols-[1.4fr_1fr_1fr]">
            {/* Brand Column */}
            <div className="space-y-3">
              <Link
                href="/"
                className="font-display inline-flex items-center gap-2 text-2xl font-black tracking-tight text-[#121212]"
              >
                <span>WARTA</span>
                <span className="nb-logo-pill">GARDU</span>
              </Link>
              <p className="max-w-sm text-sm leading-relaxed text-neutral-700">
                Portal berita warga dan redaksi independen yang menyajikan kabar
                aktual, terverifikasi, dan anti-kaku setiap hari.
              </p>
              <div className="font-mono-nb inline-block rounded-lg border-2 border-[#121212] bg-[#FFC837] px-3 py-1 text-xs font-bold">
                EDISI: {editionDate.toUpperCase()}
              </div>
            </div>

            {/* Categories Column */}
            <div>
              <h2 className="font-mono-nb mb-3 text-xs font-bold uppercase tracking-wider text-[#121212]">
                Rubrik Berita
              </h2>
              <ul className="grid grid-cols-2 gap-2 text-sm font-semibold">
                {ARTICLE_CATEGORIES.map((cat) => (
                  <li key={cat.value}>
                    <Link
                      href={`/?kategori=${cat.value}`}
                      className="inline-flex items-center gap-1.5 text-neutral-800 hover:underline"
                    >
                      <span
                        className={`inline-block h-2.5 w-2.5 rounded-full border border-[#121212] ${cat.tagBg}`}
                      />
                      {cat.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Navigation & Redaksi Column */}
            <div>
              <h2 className="font-mono-nb mb-3 text-xs font-bold uppercase tracking-wider text-[#121212]">
                Partisipasi &amp; Redaksi
              </h2>
              <ul className="space-y-2 text-sm font-semibold">
                <li>
                  <Link href="/" className="text-neutral-800 hover:underline">
                    Beranda Utama
                  </Link>
                </li>
                <li>
                  <Link
                    href="/kirim-berita"
                    className="text-neutral-800 hover:underline"
                  >
                    Kirim Berita Warga
                  </Link>
                </li>
                <li>
                  <Link
                    href="/admin"
                    className="text-neutral-800 hover:underline"
                  >
                    Masuk Meja Redaksi
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="font-mono-nb mt-8 flex flex-wrap items-center justify-between gap-3 border-t-2 border-dashed border-[#121212] pt-5 text-xs font-bold text-neutral-700">
            <span>
              &copy; {new Date().getFullYear()} WARTA GARDU. Seluruh hak cipta
              dilindungi.
            </span>
            <span>Independen · Terverifikasi · Anti-Kaku</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
