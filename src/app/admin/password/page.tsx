import { AdminNav } from "@/components/AdminNav";
import { ChangeOwnPasswordForm } from "@/components/ChangeOwnPasswordForm";
import { requirePagePermission } from "@/lib/authorization";

export default async function AdminPasswordPage() {
  const admin = await requirePagePermission("article:read");

  return (
    <div className="min-h-screen">
      <AdminNav admin={admin} activePath="/admin/password" />
      <main className="mx-auto max-w-xl space-y-6 px-4 pt-7 pb-16">
        <div>
          <h1 className="nb-section-title">UBAH PASSWORD</h1>
          <p className="mt-2 text-sm font-medium text-neutral-700">
            Perbarui password akun Anda ({admin.email}) secara berkala untuk
            menjaga keamanan akses redaksi.
          </p>
        </div>

        <ChangeOwnPasswordForm />
      </main>
    </div>
  );
}
