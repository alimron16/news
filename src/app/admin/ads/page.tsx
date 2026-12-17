import { AdminAdsManager } from "@/components/AdminAdsManager";
import { AdminNav } from "@/components/AdminNav";
import { requirePagePermission } from "@/lib/authorization";
import { adRepository } from "@/repositories/ad.repository";

export default async function AdminAdsPage() {
  const admin = await requirePagePermission("ads:manage");
  const ads = await adRepository.listAll();

  return (
    <div className="min-h-screen">
      <AdminNav admin={admin} activePath="/admin/ads" />
      <main className="mx-auto max-w-[1180px] px-4 pt-7 pb-16">
        <AdminAdsManager ads={ads} />
      </main>
    </div>
  );
}
