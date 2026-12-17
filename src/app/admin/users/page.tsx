import { AdminNav } from "@/components/AdminNav";
import {
  AdminUsersManager,
  type AdminUserItem,
} from "@/components/AdminUsersManager";
import { requirePagePermission } from "@/lib/authorization";
import { formatDateTimeId } from "@/lib/format";
import { adminRepository } from "@/repositories/admin.repository";

export default async function AdminUsersPage() {
  const admin = await requirePagePermission("admin:manage");
  const rows = await adminRepository.listAll();

  const admins: AdminUserItem[] = rows.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    isActive: row.isActive,
    createdAt: formatDateTimeId(row.createdAt),
  }));

  return (
    <div className="min-h-screen">
      <AdminNav admin={admin} activePath="/admin/users" />
      <main className="mx-auto max-w-[1180px] px-4 pt-7 pb-16">
        <AdminUsersManager currentAdminId={admin.id} admins={admins} />
      </main>
    </div>
  );
}
