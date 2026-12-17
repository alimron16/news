import { AdminNav } from "@/components/AdminNav";
import { requirePagePermission } from "@/lib/authorization";
import { formatDateTimeId } from "@/lib/format";
import { auditRepository } from "@/repositories/audit.repository";

function getActionBadgeColor(action: string): string {
  if (action.includes("PUBLISH") || action.includes("CREATE")) {
    return "bg-[#B8F227]";
  }
  if (action.includes("DELETE")) {
    return "bg-[#FF5CA8]";
  }
  if (action.includes("REJECT")) {
    return "bg-[#FFC837]";
  }
  if (action.includes("ADMIN")) {
    return "bg-[#9B72FF]";
  }
  return "bg-[#2CEAA3]";
}

export default async function AdminLogsPage() {
  const admin = await requirePagePermission("audit:read");
  const logs = await auditRepository.listRecent(100);

  return (
    <div className="min-h-screen">
      <AdminNav admin={admin} activePath="/admin/logs" />
      <main className="mx-auto max-w-[1180px] space-y-6 px-4 pt-7 pb-16">
        <div>
          <h1 className="nb-section-title">AUDIT LOG AKTIVITAS</h1>
          <p className="mt-2 text-sm font-medium text-neutral-700">
            Jejak 100 aktivitas terbaru redaksi (siapa melakukan apa, ke target
            mana, dan kapan).
          </p>
        </div>

        {/* Mobile Cards (Mobile-First) */}
        <div className="space-y-3 md:hidden">
          {logs.length === 0 ? (
            <div className="nb-card p-8 text-center text-sm font-semibold text-neutral-600">
              Belum ada catatan audit log.
            </div>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="nb-card space-y-2.5 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`nb-tag ${getActionBadgeColor(log.action)}`}>
                    {log.action}
                  </span>
                  <span className="font-mono-nb text-[11px] text-neutral-600">
                    {formatDateTimeId(log.createdAt, "short", "short")}
                  </span>
                </div>
                <div className="text-sm font-bold text-[#121212]">
                  {log.admin.name}{" "}
                  <span className="font-mono-nb text-xs font-normal text-neutral-600">
                    ({log.admin.role})
                  </span>
                </div>
                <div className="font-mono-nb text-[11px] text-neutral-700">
                  TARGET: <strong>{log.targetType}</strong> · {log.targetId}
                </div>
                {log.metadata && (
                  <pre className="font-mono-nb overflow-x-auto rounded-lg border-2 border-[#121212] bg-[#F6F1E3] p-2 text-[11px] text-[#121212]">
                    {JSON.stringify(log.metadata, null, 2)}
                  </pre>
                )}
              </div>
            ))
          )}
        </div>

        {/* Desktop Table */}
        <div className="nb-card hidden overflow-hidden md:block">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="font-mono-nb border-b-[3px] border-[#121212] bg-[#121212] text-xs uppercase text-[#B8F227]">
                <tr>
                  <th className="px-4 py-3.5">Waktu</th>
                  <th className="px-4 py-3.5">Admin</th>
                  <th className="px-4 py-3.5">Aksi</th>
                  <th className="px-4 py-3.5">Target</th>
                  <th className="px-4 py-3.5">Detail / Metadata</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-[#121212]/20">
                {logs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-10 text-center text-sm font-semibold text-neutral-600"
                    >
                      Belum ada catatan audit log.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr
                      key={log.id}
                      className="align-top hover:bg-[#F6F1E3]/70"
                    >
                      <td className="font-mono-nb whitespace-nowrap px-4 py-3.5 text-xs font-medium text-neutral-700">
                        {formatDateTimeId(log.createdAt, "medium", "medium")}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-[#121212]">
                          {log.admin.name}
                        </div>
                        <div className="font-mono-nb text-xs text-neutral-600">
                          {log.admin.email} ({log.admin.role})
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={`nb-tag ${getActionBadgeColor(log.action)}`}
                        >
                          {log.action}
                        </span>
                      </td>
                      <td className="font-mono-nb whitespace-nowrap px-4 py-3.5 text-xs">
                        <div className="font-bold text-[#121212]">
                          {log.targetType}
                        </div>
                        <div className="text-[11px] text-neutral-600">
                          {log.targetId}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        {log.metadata ? (
                          <pre className="font-mono-nb max-w-md overflow-x-auto rounded-lg border-2 border-[#121212] bg-[#F6F1E3] p-2.5 text-[11px] text-[#121212]">
                            {JSON.stringify(log.metadata, null, 2)}
                          </pre>
                        ) : (
                          <span className="font-mono-nb text-xs text-neutral-400">
                            -
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
