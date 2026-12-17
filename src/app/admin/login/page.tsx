import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/AdminLoginForm";
import { auth } from "@/lib/auth";

interface AdminLoginPageProps {
  searchParams: Promise<{ callbackUrl?: string }>;
}

export default async function AdminLoginPage({
  searchParams,
}: AdminLoginPageProps) {
  const session = await auth();
  if (session?.user?.id) {
    redirect("/admin");
  }

  const { callbackUrl } = await searchParams;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="mb-6">
        <Link
          href="/"
          className="font-display flex items-center gap-2 text-3xl font-black tracking-tight text-[#121212]"
        >
          <span>WARTA</span>
          <span className="nb-logo-pill">ADMIN</span>
        </Link>
      </div>

      <div className="nb-card w-full max-w-md p-7 shadow-[10px_10px_0px_#121212]">
        <div className="mb-6 border-b-[3px] border-dashed border-[#121212] pb-4">
          <span className="nb-tag mb-2 bg-[#FFC837]">AKSES TERPROTEKSI</span>
          <h1 className="font-display text-2xl font-black text-[#121212]">
            Login Meja Redaksi
          </h1>
          <p className="mt-1 text-sm text-neutral-700">
            Masuk menggunakan akun admin yang aktif untuk moderasi berita.
          </p>
        </div>

        <AdminLoginForm callbackUrl={callbackUrl || "/admin"} />

        <div className="mt-5 border-t-2 border-dashed border-[#121212] pt-4 text-center">
          <Link
            href="/"
            className="font-mono-nb text-xs font-bold underline underline-offset-4 hover:bg-[#B8F227]"
          >
            ← KEMBALI KE PORTAL PUBLIK
          </Link>
        </div>
      </div>
    </div>
  );
}
