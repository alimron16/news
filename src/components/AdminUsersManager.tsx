"use client";

import type { Role } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { UiIcon } from "@/components/UiIcon";
import {
  createAdminAction,
  resetAdminPasswordAction,
  toggleAdminActiveAction,
  updateAdminRoleAction,
} from "@/actions/admin.actions";

export interface AdminUserItem {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
}

interface AdminUsersManagerProps {
  currentAdminId: string;
  admins: AdminUserItem[];
}

const ROLES: Role[] = ["SUPER_ADMIN", "EDITOR", "STAFF"];

export function AdminUsersManager({
  currentAdminId,
  admins,
}: AdminUsersManagerProps) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [resetTarget, setResetTarget] = useState<{
    id: string;
    name: string;
    email: string;
  } | null>(null);
  const [resetPassword, setResetPassword] = useState("");

  function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setFeedback(null);

    startTransition(async () => {
      const res = await createAdminAction(formData);
      if (res.ok) {
        formRef.current?.reset();
        setFeedback({
          type: "success",
          text: res.message || "Admin ditambahkan.",
        });
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          text: res.error || "Gagal menambah admin.",
        });
      }
    });
  }

  function handleRoleChange(adminId: string, role: Role) {
    setFeedback(null);
    startTransition(async () => {
      const res = await updateAdminRoleAction({ adminId, role });
      if (res.ok) {
        setFeedback({
          type: "success",
          text: res.message || "Role diperbarui.",
        });
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          text: res.error || "Gagal mengubah role.",
        });
      }
    });
  }

  function handleToggleActive(adminId: string, nextActive: boolean) {
    setFeedback(null);
    startTransition(async () => {
      const res = await toggleAdminActiveAction({
        adminId,
        isActive: nextActive,
      });
      if (res.ok) {
        setFeedback({
          type: "success",
          text: res.message || "Status diperbarui.",
        });
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          text: res.error || "Gagal mengubah status.",
        });
      }
    });
  }

  function handleResetPasswordSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!resetTarget) return;
    setFeedback(null);

    startTransition(async () => {
      const res = await resetAdminPasswordAction({
        adminId: resetTarget.id,
        newPassword: resetPassword,
      });
      if (res.ok) {
        setResetTarget(null);
        setResetPassword("");
        setFeedback({
          type: "success",
          text: res.message || "Password berhasil direset.",
        });
      } else {
        setFeedback({
          type: "error",
          text: res.error || "Gagal mereset password.",
        });
      }
    });
  }

  return (
    <div className="space-y-7">
      <div>
        <h1 className="nb-section-title">MANAJEMEN ADMIN &amp; ROLE</h1>
        <p className="mt-2 text-sm font-medium text-neutral-700">
          Kelola akun redaksi, ubah role RBAC, atau nonaktifkan akses secara
          instan.
        </p>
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

      {/* Create Admin Form */}
      <form
        ref={formRef}
        onSubmit={handleCreate}
        className="nb-card space-y-4 bg-[#FFC837] p-6"
      >
        <div className="flex items-center justify-between border-b-2 border-dashed border-[#121212] pb-3">
          <h2 className="font-display text-xl font-black">Tambah Admin Baru</h2>
          <span className="nb-tag bg-[#FFFDF7]">RBAC/PBAC</span>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="nb-label">Nama *</label>
            <input
              name="name"
              type="text"
              required
              minLength={2}
              placeholder="Nama admin"
              className="nb-input bg-[#FFFDF7]"
            />
          </div>
          <div>
            <label className="nb-label">Email *</label>
            <input
              name="email"
              type="email"
              required
              placeholder="editor@newsportal.local"
              className="nb-input bg-[#FFFDF7]"
            />
          </div>
          <div>
            <label className="nb-label">Password (min. 8) *</label>
            <input
              name="password"
              type="password"
              required
              minLength={8}
              placeholder="Min. 8 karakter"
              className="nb-input bg-[#FFFDF7]"
            />
          </div>
          <div>
            <label className="nb-label">Role *</label>
            <select
              name="role"
              defaultValue="EDITOR"
              className="nb-input bg-[#FFFDF7]"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isPending}
            className="nb-btn nb-btn-lime"
          >
            {isPending ? "MENYIMPAN..." : "＋ TAMBAH ADMIN"}
          </button>
        </div>
      </form>

      {/* Inline Reset Password Panel (SUPER_ADMIN) */}
      {resetTarget && (
        <form
          onSubmit={handleResetPasswordSubmit}
          className="nb-card space-y-4 bg-[#2CEAA3] p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-dashed border-[#121212] pb-2.5">
            <div>
              <h2 className="font-display text-lg font-black text-[#121212]">
                Reset Password: {resetTarget.name}
              </h2>
              <p className="font-mono-nb text-xs font-bold text-[#121212]/80">
                {resetTarget.email}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setResetTarget(null);
                setResetPassword("");
              }}
              className="nb-btn nb-btn-pink px-3 py-1 text-xs"
            >
              TUTUP [X]
            </button>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="nb-label">
                Password Baru (Min. 8 Karakter) *
              </label>
              <input
                type="password"
                required
                minLength={8}
                maxLength={100}
                value={resetPassword}
                onChange={(e) => setResetPassword(e.target.value)}
                placeholder="Masukkan password baru untuk admin ini"
                className="nb-input bg-[#FFFDF7]"
              />
            </div>
            <button
              type="submit"
              disabled={isPending || resetPassword.length < 8}
              className="nb-btn nb-btn-ink px-5 py-2.5 text-xs"
            >
              {isPending ? "MERESET..." : "SIMPAN PASSWORD BARU →"}
            </button>
          </div>
        </form>
      )}

      {/* Mobile Cards (Mobile-First) */}
      <div className="space-y-3 md:hidden">
        {admins.map((item) => {
          const isSelf = item.id === currentAdminId;
          return (
            <div key={item.id} className="nb-card space-y-3 p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-bold text-[#121212]">
                    {item.name}{" "}
                    {isSelf && (
                      <span className="nb-tag ml-1 bg-[#9B72FF] text-[10px]">
                        ANDA
                      </span>
                    )}
                  </div>
                  <div className="font-mono-nb truncate text-xs text-neutral-600">
                    {item.email}
                  </div>
                </div>
                <span
                  className={`nb-tag shrink-0 ${
                    item.isActive ? "bg-[#B8F227]" : "bg-[#FF5CA8]"
                  }`}
                >
                  {item.isActive ? "AKTIF" : "NONAKTIF"}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-dashed border-[#121212] pt-3">
                <select
                  disabled={isPending || isSelf}
                  value={item.role}
                  onChange={(e) =>
                    handleRoleChange(item.id, e.target.value as Role)
                  }
                  className="font-mono-nb rounded-lg border-2 border-[#121212] bg-[#FFFDF7] px-2.5 py-1.5 text-xs font-bold disabled:opacity-50"
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isPending || isSelf}
                    onClick={() => {
                      setResetTarget({
                        id: item.id,
                        name: item.name,
                        email: item.email,
                      });
                      setResetPassword("");
                    }}
                    className="nb-btn nb-btn-cyan px-3 py-1 text-xs"
                  >
                    RESET PW
                  </button>
                  <button
                    type="button"
                    disabled={isPending || isSelf}
                    onClick={() => handleToggleActive(item.id, !item.isActive)}
                    className={`nb-btn px-3 py-1 text-xs ${
                      item.isActive ? "nb-btn-pink" : "nb-btn-lime"
                    }`}
                  >
                    {item.isActive ? "NONAKTIFKAN" : "AKTIFKAN"}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Admin Table */}
      <div className="nb-card hidden overflow-hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="font-mono-nb border-b-[3px] border-[#121212] bg-[#121212] text-xs uppercase text-[#B8F227]">
              <tr>
                <th className="px-4 py-3.5">Nama &amp; Email</th>
                <th className="px-4 py-3.5">Role</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Dibuat</th>
                <th className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-[#121212]/20">
              {admins.map((item) => {
                const isSelf = item.id === currentAdminId;
                return (
                  <tr key={item.id} className="hover:bg-[#F6F1E3]/70">
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-[#121212]">
                        {item.name}{" "}
                        {isSelf && (
                          <span className="nb-tag ml-1 bg-[#9B72FF] text-[10px]">
                            ANDA
                          </span>
                        )}
                      </div>
                      <div className="font-mono-nb text-xs text-neutral-600">
                        {item.email}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        disabled={isPending || isSelf}
                        value={item.role}
                        onChange={(e) =>
                          handleRoleChange(item.id, e.target.value as Role)
                        }
                        className="font-mono-nb rounded-lg border-2 border-[#121212] bg-[#FFFDF7] px-2.5 py-1 text-xs font-bold disabled:opacity-50"
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`nb-tag ${
                          item.isActive ? "bg-[#B8F227]" : "bg-[#FF5CA8]"
                        }`}
                      >
                        {item.isActive ? "AKTIF" : "NONAKTIF"}
                      </span>
                    </td>
                    <td className="font-mono-nb px-4 py-3.5 text-xs text-neutral-700">
                      {item.createdAt}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isPending || isSelf}
                          onClick={() => {
                            setResetTarget({
                              id: item.id,
                              name: item.name,
                              email: item.email,
                            });
                            setResetPassword("");
                          }}
                          className="nb-btn nb-btn-cyan px-3 py-1 text-xs"
                        >
                          RESET PW
                        </button>
                        <button
                          type="button"
                          disabled={isPending || isSelf}
                          onClick={() =>
                            handleToggleActive(item.id, !item.isActive)
                          }
                          className={`nb-btn px-3 py-1 text-xs ${
                            item.isActive ? "nb-btn-pink" : "nb-btn-lime"
                          }`}
                        >
                          {item.isActive ? "NONAKTIFKAN" : "AKTIFKAN"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
