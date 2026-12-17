import { AdminNav } from "@/components/AdminNav";
import { AdminTickerSettingsForm } from "@/components/AdminTickerSettingsForm";
import { requirePagePermission } from "@/lib/authorization";
import { articleRepository } from "@/repositories/article.repository";
import { settingsRepository } from "@/repositories/settings.repository";

export default async function AdminSettingsPage() {
  const admin = await requirePagePermission("settings:manage");

  const [settings, latestArticles] = await Promise.all([
    settingsRepository.getSiteSettings(),
    articleRepository.findPublishedList(6),
  ]);

  const sampleAutoText =
    latestArticles.length > 0
      ? latestArticles.map((a) => `BREAKING: ${a.title}`).join("  •  ") + "  •  "
      : "BREAKING GARDU: Kirim berita warga tanpa perlu login • Moderasi transparan oleh tim redaksi •";

  return (
    <div className="min-h-screen">
      <AdminNav admin={admin} activePath="/admin/settings" />
      <main className="mx-auto max-w-4xl space-y-6 px-4 pt-7 pb-16">
        <div>
          <h1 className="nb-section-title">CUSTOM RUNNING TEXT</h1>
          <p className="mt-2 text-sm font-medium text-neutral-700">
            Atur kalimat berjalan, warna latar, warna teks, dan kecepatan scroll
            yang tampil di bagian paling atas portal berita.
          </p>
        </div>

        <AdminTickerSettingsForm
          initialSettings={settings}
          sampleAutoText={sampleAutoText}
        />
      </main>
    </div>
  );
}
