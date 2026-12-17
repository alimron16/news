"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { logoutAdminAction } from "@/actions/admin.actions";
import { UiIcon } from "@/components/UiIcon";
import { hasPermission, type RoleName } from "@/lib/permissions";

export interface AdminNavUser {
  name: string;
  email: string;
  role: RoleName;
}

interface AdminNavProps {
  admin: AdminNavUser;
  activePath:
    | "/admin"
    | "/admin/ads"
    | "/admin/settings"
    | "/admin/users"
    | "/admin/logs"
    | "/admin/password";
}

const ROLE_BADGE_STYLE: Record<RoleName, string> = {
  SUPER_ADMIN: "bg-[#FF5CA8]",
  EDITOR: "bg-[#2CEAA3]",
  STAFF: "bg-[#FFC837]",
};

export function AdminNav({ admin, activePath }: AdminNavProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const canManageAdmins = hasPermission(admin.role, "admin:manage");
  const canReadAudit = hasPermission(admin.role, "audit:read");
  const canManageSettings = hasPermission(admin.role, "settings:manage");
  const canManageAds = hasPermission(admin.role, "ads:manage");

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setDrawerOpen(false);
    }
    if (drawerOpen) {
      window.addEventListener("keydown", onKeyDown);
      return () => window.removeEventListener("keydown", onKeyDown);
    }
  }, [drawerOpen]);

  const navItems: Array<{
    href:
      | "/admin"
      | "/admin/ads"
      | "/admin/settings"
      | "/admin/users"
      | "/admin/logs"
      | "/admin/password";
    label: string;
    badge: string;
    visible: boolean;
  }> = [
    { href: "/admin", label: "Moderasi Artikel", badge: "FEED", visible: true },
    {
      href: "/admin/ads",
      label: "Slot Iklan",
      badge: "ADS",
      visible: canManageAds,
    },
    {
      href: "/admin/settings",
      label: "Running Text",
      badge: "STYLE",
      visible: canManageSettings,
    },
    {
      href: "/admin/users",
      label: "Manajemen Admin",
      badge: "RBAC",
      visible: canManageAdmins,
    },
    {
      href: "/admin/logs",
      label: "Audit Log",
      badge: "LOG",
      visible: canReadAudit,
    },
    {
      href: "/admin/password",
      label: "Ubah Password",
      badge: "KEY",
      visible: true,
    },
  ];

  const visibleItems = navItems.filter((item) => item.visible);

  return (
    <>
      {/* Admin Running Strip */}
      <div className="nb-ticker-wrap" aria-label="Status panel redaksi">
        <div className="font-mono-nb mx-auto flex max-w-[1180px] items-center justify-between gap-2 px-3 text-[11px] font-bold sm:px-4 sm:text-xs">
          <span className="inline-flex items-center gap-1.5 truncate">
            <UiIcon name="zap" className="h-3.5 w-3.5" />
            <span className="truncate">MEJA REDAKSI WARTA GARDU</span>
          </span>
          <span className="hidden sm:inline">
            LOGIN SEBAGAI: {admin.name.toUpperCase()} ({admin.role})
          </span>
          <span className="shrink-0 sm:hidden">{admin.role}</span>
        </div>
      </div>

      {/* Sticky Topbar */}
      <header className="nb-topbar">
        <div className="mx-auto flex max-w-[1180px] items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
          <div className="flex items-center gap-4 lg:gap-5">
            <Link
              href="/admin"
              className="font-display flex shrink-0 items-center gap-1.5 text-lg font-black tracking-tight text-[#121212] sm:gap-2 sm:text-2xl"
            >
              <span>WARTA</span>
              <span className="nb-logo-pill">ADMIN</span>
            </Link>

            <nav className="hidden items-center gap-2 lg:flex">
              {visibleItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`nb-chip ${
                    activePath === item.href ? "nb-chip-active" : ""
                  }`}
                >
                  {item.label}
                </Link>
              ))}
              <Link href="/" className="nb-chip">
                LIHAT PUBLIK →
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <span
              className={`nb-tag hidden md:inline-flex ${
                ROLE_BADGE_STYLE[admin.role]
              }`}
            >
              {admin.role}
            </span>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka menu admin"
              className="nb-btn nb-btn-amber lg:hidden"
            >
              <UiIcon name="menu" className="h-4 w-4" />
              <span className="hidden sm:inline">MENU</span>
            </button>

            <form action={logoutAdminAction}>
              <button type="submit" className="nb-btn nb-btn-pink">
                KELUAR
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Mobile/Tablet Drawer Backdrop */}
      <div
        onClick={() => setDrawerOpen(false)}
        aria-hidden={!drawerOpen}
        className={`fixed inset-0 z-50 bg-[#121212]/55 backdrop-blur-[2px] transition-opacity duration-200 lg:hidden ${
          drawerOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
      />

      {/* Mobile/Tablet Cyan Side Drawer */}
      <aside
        aria-label="Menu navigasi admin"
        className={`nb-drawer fixed top-0 bottom-0 left-0 z-50 flex w-[min(320px,86vw)] flex-col justify-between overflow-y-auto p-5 transition-transform duration-200 ease-out lg:hidden ${
          drawerOpen ? "translate-x-0" : "-translate-x-[108%]"
        }`}
      >
        <div>
          <div className="mb-5 flex items-center justify-between border-b-[3px] border-[#121212] pb-3.5">
            <div className="font-display -rotate-2 rounded-lg border-[2.5px] border-[#121212] bg-[#FFFDF7] px-2.5 py-1 text-xl font-black">
              REDAKSI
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
            {visibleItems.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setDrawerOpen(false)}
                  className={`nb-drawer-item ${
                    activePath === item.href ? "nb-drawer-item-active" : ""
                  }`}
                >
                  <span>{item.label}</span>
                  <span className="font-mono-nb rounded-full bg-[#121212] px-2.5 py-0.5 text-[0.7rem] text-[#FFFDF7]">
                    {item.badge}
                  </span>
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/"
                onClick={() => setDrawerOpen(false)}
                className="nb-drawer-item"
              >
                <span>Lihat Portal Publik</span>
                <span className="font-mono-nb rounded-full bg-[#121212] px-2.5 py-0.5 text-[0.7rem] text-[#FFFDF7]">
                  WEB
                </span>
              </Link>
            </li>
          </ul>
        </div>

        <div className="font-mono-nb mt-6 space-y-1 rounded-xl border-[2.5px] border-[#121212] bg-[#FFFDF7] p-3 text-xs">
          <div>
            <strong>ADMIN:</strong> {admin.name}
          </div>
          <div>
            <strong>EMAIL:</strong> {admin.email}
          </div>
          <div>
            <strong>ROLE:</strong> {admin.role}
          </div>
        </div>
      </aside>
    </>
  );
}
