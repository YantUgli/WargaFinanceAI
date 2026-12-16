"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Home, LogOut } from "lucide-react";
import { useChatStore } from "../chat/chatStore";

interface AdminUnsavedContextValue {
  isDirty: boolean;
  setIsDirty: (dirty: boolean) => void;
}

const AdminUnsavedContext = createContext<AdminUnsavedContextValue>({
  isDirty: false,
  setIsDirty: () => {},
});

/**
 * Registers whether the current admin page has unsaved changes so shell navigation
 * and browser tab closing warn before discarding edits.
 */
export function useAdminUnsavedGuard(dirty: boolean) {
  const { setIsDirty } = useContext(AdminUnsavedContext);

  useEffect(() => {
    setIsDirty(dirty);
    return () => setIsDirty(false);
  }, [dirty, setIsDirty]);

  useEffect(() => {
    if (!dirty || typeof window === "undefined") return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [dirty]);
}

export interface AdminShellProps {
  ownerName: string;
  email: string;
  activeNav: "home" | "materi";
  children: React.ReactNode;
}

/**
 * Shared admin header and paper workspace shell with role-consistent logout behaviour.
 */
export default function AdminShell({ ownerName, email, activeNav, children }: AdminShellProps) {
  const router = useRouter();
  const { user, loadData, logoutUser } = useChatStore();
  const [loggingOut, setLoggingOut] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const loggingOutRef = useRef(false);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const confirmLeaveIfDirty = useCallback(() => {
    if (!isDirty) return true;
    return window.confirm("Ada perubahan yang belum disimpan. Yakin ingin meninggalkan halaman ini?");
  }, [isDirty]);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!confirmLeaveIfDirty()) {
      e.preventDefault();
    }
  };

  const handleLogout = async () => {
    if (loggingOutRef.current) return;
    if (!confirmLeaveIfDirty()) return;
    loggingOutRef.current = true;
    setLoggingOut(true);
    try {
      await logoutUser();
      router.replace("/");
      router.refresh();
    } finally {
      loggingOutRef.current = false;
      setLoggingOut(false);
    }
  };

  const displayName = user && !user.isDemo && user.ownerName ? user.ownerName : ownerName;
  const displayEmail = user && !user.isDemo && user.email ? user.email : email;

  const navItems = [
    { id: "home" as const, href: "/admin", label: "Beranda", icon: Home },
    { id: "materi" as const, href: "/admin/materi", label: "Materi Belajar", icon: BookOpen },
  ];

  return (
    <AdminUnsavedContext.Provider value={{ isDirty, setIsDirty }}>
      <div data-tab="catat" className="flex min-h-dvh flex-col bg-surface text-ink">
        <header className="on-field shrink-0 bg-field text-on-accent">
          <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:h-16 lg:px-8">
            <Link
              href="/admin"
              onClick={handleNavClick}
              className="inline-flex h-11 items-center gap-2.5 whitespace-nowrap rounded-control pr-2 text-lg font-extrabold tracking-tight [font-variation-settings:'wdth'_112]"
            >
              <Image
                src="/brand/simbol-putih.svg"
                alt=""
                width={28}
                height={28}
                unoptimized
                aria-hidden="true"
                className="h-7 w-7 shrink-0"
              />
              <span>
                WargaFinance <span className="font-semibold">AI</span>
              </span>
            </Link>

            <nav aria-label="Navigasi admin" className="hidden items-center gap-1 sm:flex">
              {navItems.map((item) => {
                const active = item.id === activeNav;
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={handleNavClick}
                    aria-current={active ? "page" : undefined}
                    className={`relative inline-flex h-14 items-center px-3 text-base font-bold lg:h-16 lg:px-4 ${
                      active ? "text-on-accent" : "text-on-accent-muted hover:text-on-accent"
                    }`}
                  >
                    {item.label}
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-3 bottom-0 h-[3px] rounded-t-full bg-on-accent"
                      />
                    )}
                  </Link>
                );
              })}
            </nav>

            <div className="ml-auto flex items-center gap-3">
              <div className="hidden text-right md:block">
                <p className="text-sm font-semibold leading-tight text-on-accent">{displayName}</p>
                {displayEmail && (
                  <p className="text-xs leading-tight text-on-accent-muted">{displayEmail}</p>
                )}
              </div>
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleLogout}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-control border-[1.5px] border-white/60 px-3.5 text-sm font-semibold text-on-accent hover:bg-white/15 disabled:opacity-60 sm:text-base"
              >
                <LogOut aria-hidden="true" className="h-4 w-4" />
                {loggingOut ? "Keluar..." : "Keluar"}
              </button>
            </div>
          </div>

          <nav
            aria-label="Navigasi admin ponsel"
            className="mx-auto grid max-w-7xl grid-cols-2 border-t border-white/20 sm:hidden"
          >
            {navItems.map((item) => {
              const active = item.id === activeNav;
              const Icon = item.icon;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={handleNavClick}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex h-11 items-center justify-center gap-2 text-sm font-bold ${
                    active ? "bg-white/15 text-on-accent" : "text-on-accent-muted hover:bg-white/10"
                  }`}
                >
                  <Icon aria-hidden="true" className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </AdminUnsavedContext.Provider>
  );
}
