"use client";

import React, { useEffect, useRef, useState } from "react";
import { LogOut, UserRound, X } from "lucide-react";
import type { User } from "../chat/chatStore";
import { getBrowserSupabase } from "@/lib/supabase/client";

interface ProfileMenuProps {
  user: User;
  isDemo: boolean;
  onLogout: () => void | Promise<void>;
}

// Profile sheet in the top bar, away from the frequent controls at the
// bottom of the screen. Logout lives here and always asks first.
export default function ProfileMenu({ user, isDemo, onLogout }: ProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const logoutRef = useRef<HTMLButtonElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  const close = (restoreFocus = true) => {
    setOpen(false);
    setConfirming(false);
    if (restoreFocus) triggerRef.current?.focus();
  };

  // Focus the first useful control of whichever view is showing
  useEffect(() => {
    if (!open) return;
    if (confirming) cancelRef.current?.focus();
    else closeRef.current?.focus();
  }, [open, confirming]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      if (confirming) {
        setConfirming(false);
        requestAnimationFrame(() => logoutRef.current?.focus());
      } else {
        close();
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) close(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open, confirming]);

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="profile-sheet"
        className="flex h-11 min-w-11 items-center justify-center gap-2 rounded-full px-2.5 text-on-accent hover:bg-white/15 lg:px-3"
      >
        <UserRound aria-hidden="true" className="h-5 w-5" />
        <span className="sr-only lg:not-sr-only lg:text-sm lg:font-semibold">Profil</span>
      </button>

      {open && (
        <div
          id="profile-sheet"
          role="dialog"
          aria-labelledby={confirming ? "logout-confirm-title" : "profile-title"}
          aria-describedby={confirming ? "logout-confirm-desc" : undefined}
          className="fixed right-3 top-14 z-50 w-[min(22rem,calc(100vw-1.5rem))] rounded-sheet border border-line bg-surface-raised p-5 text-ink shadow-[0_12px_32px_-12px_rgb(26_34_48/0.35)] lg:top-16"
        >
          {confirming ? (
            <div className="flex flex-col gap-3">
              <p id="logout-confirm-title" className="text-lg font-bold">
                Keluar dari akun?
              </p>
              <p id="logout-confirm-desc" className="text-base text-ink-muted">
                Catatan kas dan riwayat obrolan tetap tersimpan di perangkat ini.
              </p>
              <div className="mt-1 flex justify-end gap-2">
                <button
                  ref={cancelRef}
                  type="button"
                  onClick={() => {
                    setConfirming(false);
                    requestAnimationFrame(() => logoutRef.current?.focus());
                  }}
                  className="h-11 rounded-control border border-line-strong px-4 text-base font-semibold hover:bg-surface-sunk"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={async () => {
                    setLoggingOut(true);
                    try {
                      if (onLogout) {
                        await onLogout();
                      } else if (!isDemo) {
                        await getBrowserSupabase()?.auth.signOut();
                      }
                    } finally {
                      setLoggingOut(false);
                      close(false);
                    }
                  }}
                  className="h-11 rounded-control bg-expense px-4 text-base font-semibold text-on-accent hover:brightness-110 disabled:opacity-60"
                >
                  {loggingOut ? "Keluar..." : "Keluar"}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p id="profile-title" className="text-lg font-bold leading-snug">
                    {user.shopName || user.ownerName}
                  </p>
                  {user.shopName && <p className="text-base text-ink-muted">{user.ownerName}</p>}
                </div>
                <button
                  ref={closeRef}
                  type="button"
                  onClick={() => close()}
                  aria-label="Tutup profil"
                  className="-mr-2 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-sunk"
                >
                  <X aria-hidden="true" className="h-5 w-5" />
                </button>
              </div>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                {user.category && (
                  <>
                    <dt className="text-ink-muted">Usaha</dt>
                    <dd className="min-w-0">{user.category}</dd>
                  </>
                )}
                <dt className="text-ink-muted">Email</dt>
                <dd className="min-w-0 break-all">{user.email}</dd>
              </dl>
              {isDemo && (
                <p className="rounded-control bg-surface-sunk px-3 py-2 text-sm text-ink">
                  Mode demo: semua catatan di dalamnya data contoh, bukan usaha sungguhan.
                </p>
              )}
              <button
                ref={logoutRef}
                type="button"
                onClick={() => setConfirming(true)}
                className="flex h-11 items-center justify-center gap-2 rounded-control border border-line-strong text-base font-semibold text-expense hover:bg-expense-tint"
              >
                <LogOut aria-hidden="true" className="h-4 w-4" />
                Keluar akun
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
