"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useChatStore } from "@/features/chat/chatStore";
import { homeRouteForRole } from "@/lib/roleRoutes";

export interface PendampingShellProps {
  ownerName: string;
  email: string;
  children: React.ReactNode;
}

/**
 * Shared header and paper workspace shell for `/pendamping` routes.
 * Mirrors RolePlaceholder's client-side role check and logout flow.
 */
export default function PendampingShell({ ownerName, email, children }: PendampingShellProps) {
  const router = useRouter();
  const { user, isHydrated, loadData, logoutUser } = useChatStore();
  const [loggingOut, setLoggingOut] = useState(false);
  const loggingOutRef = useRef(false);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!isHydrated || loggingOutRef.current) return;
    if (!user || user.isDemo) {
      router.replace("/login");
      return;
    }
    if (user.role !== "pendamping") {
      router.replace(homeRouteForRole(user.role));
    }
  }, [isHydrated, user, router]);

  const displayName = user && !user.isDemo && user.ownerName ? user.ownerName : ownerName;
  const displayEmail = user && !user.isDemo && user.email ? user.email : email;

  const handleLogout = async () => {
    if (loggingOutRef.current) return;
    loggingOutRef.current = true;
    setLoggingOut(true);
    try {
      await logoutUser();
      // Keep loggingOutRef set: the role guard above must not send us to /login
      // while the landing page is loading.
      router.replace("/");
      router.refresh();
    } catch (err) {
      loggingOutRef.current = false;
      throw err;
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div data-tab="catat" className="flex min-h-dvh flex-col bg-surface text-ink">
      <header className="on-field shrink-0 bg-field text-on-accent">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-16 lg:px-8">
          <Link
            href="/pendamping"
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

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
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

        <div className="mx-auto flex max-w-4xl flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-t border-white/20 px-4 py-2 sm:hidden">
          <p className="text-sm font-semibold text-on-accent">{displayName}</p>
          {displayEmail && (
            <p className="text-xs text-on-accent-muted break-all">{displayEmail}</p>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {children}
      </main>
    </div>
  );
}
