"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useChatStore } from "../chat/chatStore";
import { homeRouteForRole, type AppRole } from "@/lib/roleRoutes";

interface RolePlaceholderProps {
  expectedRole: Exclude<AppRole, "pemilik">;
  title: string;
  ownerName: string;
  email: string;
  description: string;
}

/**
 * Minimal placeholder shell for /pendamping and /admin until their feature tasks land.
 */
export default function RolePlaceholder({
  expectedRole,
  title,
  ownerName,
  email,
  description,
}: RolePlaceholderProps) {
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
    if (user.role !== expectedRole) {
      router.replace(homeRouteForRole(user.role));
    }
  }, [isHydrated, user, expectedRole, router]);

  const displayName = user && !user.isDemo && user.ownerName ? user.ownerName : ownerName;
  const displayEmail = user && !user.isDemo && user.email ? user.email : email;

  const handleLogout = async () => {
    loggingOutRef.current = true;
    setLoggingOut(true);
    try {
      await logoutUser();
      router.replace("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div data-tab="catat" className="flex min-h-dvh flex-col bg-surface text-ink">
      <header className="on-field shrink-0 bg-field text-on-accent">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-4 px-5 lg:h-16 lg:px-8">
          <span className="inline-flex items-center gap-2.5 whitespace-nowrap text-lg font-extrabold tracking-tight [font-variation-settings:'wdth'_112]">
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
          </span>
        </div>
      </header>

      <main className="flex flex-1 items-start justify-center px-5 py-8 lg:px-8 lg:py-14">
        <section className="flex w-full max-w-xl flex-col gap-5 rounded-sheet bg-surface-raised p-6 sm:p-8">
          <h1 className="text-2xl font-bold leading-tight text-ink">{title}</h1>

          <div className="flex flex-col gap-1">
            <p className="text-lg font-semibold text-ink">{displayName}</p>
            {displayEmail && <p className="text-sm text-ink-muted break-all">{displayEmail}</p>}
          </div>

          <p className="rounded-control bg-surface px-4 py-3 text-base text-ink">
            Segera hadir — {description}
          </p>

          <div>
            <button
              type="button"
              disabled={loggingOut}
              onClick={handleLogout}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-control border border-line-strong px-5 text-base font-semibold text-expense hover:bg-expense-tint disabled:opacity-60"
            >
              <LogOut aria-hidden="true" className="h-4 w-4" />
              {loggingOut ? "Keluar..." : "Keluar"}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
