"use client";

import React, { useRef } from "react";
import Image from "next/image";
import ProfileMenu from "./ProfileMenu";
import type { User } from "../chat/chatStore";
import { formatShortDate } from "@/lib/format";
import { localISODate } from "@/lib/period";

export type WorkspaceTab = "catat" | "bukukas" | "belajar";

export const TABS: { id: WorkspaceTab; label: string; colorVar: string }[] = [
  { id: "catat", label: "Catat", colorVar: "var(--color-accent-catat)" },
  { id: "bukukas", label: "Buku Kas", colorVar: "var(--color-accent-bukukas)" },
  { id: "belajar", label: "Belajar", colorVar: "var(--color-accent-belajar)" },
];

interface WorkspaceShellProps {
  user: User;
  isDemo: boolean;
  activeTab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

// Shell: a top bar in the active tab's denomination colour, the work area,
// and the tab bar (bottom on phones, in the top bar on desktop).
export default function WorkspaceShell({ user, isDemo, activeTab, onTabChange, onLogout, children }: WorkspaceShellProps) {
  const tabRefs = useRef<Record<WorkspaceTab, HTMLButtonElement | null>>({ catat: null, bukukas: null, belajar: null });
  const today = localISODate();

  // Arrow keys move between tabs (WAI-ARIA tabs pattern, automatic activation)
  const onTabKeyDown = (e: React.KeyboardEvent, index: number) => {
    let next = -1;
    if (e.key === "ArrowRight") next = (index + 1) % TABS.length;
    if (e.key === "ArrowLeft") next = (index - 1 + TABS.length) % TABS.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = TABS.length - 1;
    if (next < 0) return;
    e.preventDefault();
    const tab = TABS[next].id;
    onTabChange(tab);
    tabRefs.current[tab]?.focus();
  };

  return (
    <div data-tab={activeTab} className="flex h-dvh flex-col overflow-hidden bg-surface text-ink">
      <header className="on-field relative z-30 shrink-0 bg-field text-on-accent">
        <div className="flex h-14 items-center gap-3 px-5 lg:h-16 lg:px-8">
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
          <span className="whitespace-nowrap text-sm text-on-accent-muted">
            {formatShortDate(today)}
            {isDemo && <span className="hidden lg:inline"> · Data contoh</span>}
          </span>

          <nav
            aria-label="Menu utama"
            className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface-raised pb-[env(safe-area-inset-bottom)] lg:static lg:ml-auto lg:border-0 lg:bg-transparent lg:pb-0"
          >
            <div role="tablist" aria-label="Bagian aplikasi" className="grid h-16 grid-cols-3 lg:flex lg:h-16 lg:gap-1">
              {TABS.map((tab, index) => {
                const selected = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabRefs.current[tab.id] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`tab-${tab.id}`}
                    aria-selected={selected}
                    aria-controls={`panel-${tab.id}`}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => onTabChange(tab.id)}
                    onKeyDown={(e) => onTabKeyDown(e, index)}
                    style={{ "--tab-color": tab.colorVar } as React.CSSProperties}
                    className={`group relative flex flex-col items-center justify-center gap-1.5 text-sm font-bold focus-visible:outline-ink lg:flex-row lg:px-4 lg:text-base lg:focus-visible:outline-on-accent ${
                      selected
                        ? "text-[var(--tab-color)] lg:text-on-accent"
                        : "text-ink-muted hover:text-ink lg:text-on-accent-muted lg:hover:text-on-accent"
                    }`}
                  >
                    {/* Denomination swatch: full colour on the active tab */}
                    <span
                      aria-hidden="true"
                      className={`h-1 w-8 rounded-full bg-[var(--tab-color)] lg:hidden ${selected ? "" : "opacity-30"}`}
                    />
                    {tab.label}
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-3 bottom-0 hidden h-[3px] rounded-t-full bg-on-accent lg:block ${selected ? "" : "lg:hidden"}`}
                    />
                  </button>
                );
              })}
            </div>
          </nav>

          <div className="ml-auto lg:ml-4">
            <ProfileMenu user={user} isDemo={isDemo} onLogout={onLogout} />
          </div>
        </div>
      </header>

      <main
        id={`panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`tab-${activeTab}`}
        className="relative min-h-0 flex-1 pb-16 lg:pb-0"
      >
        {children}
      </main>
    </div>
  );
}
