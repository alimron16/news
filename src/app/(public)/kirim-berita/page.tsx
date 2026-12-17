import Link from "next/link";
import { PublicSubmitForm } from "@/components/PublicSubmitForm";

export default function KirimBeritaPage() {
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link href="/" className="nb-btn nb-btn-card">
          ← KEMBALI KE BERANDA
        </Link>
        <span className="nb-tag bg-[#FFC837]">TANPA LOGIN</span>
      </div>

      <div className="nb-card bg-[#FFC837] p-6">
        <h1 className="font-display text-2xl font-black sm:text-3xl">
          Kirim Berita ke Meja Redaksi
        </h1>
        <p className="mt-2 text-sm font-medium text-[#121212]">
          Bagikan kabar terbaru tanpa perlu membuat akun. Semua kiriman publik
          otomatis masuk antrean moderasi (
          <span className="font-mono-nb font-bold">PENDING</span>) dan akan
          ditinjau admin sebelum dipublikasikan.
        </p>
      </div>

      <PublicSubmitForm turnstileSiteKey={turnstileSiteKey} />
    </div>
  );
}
