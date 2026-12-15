import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import GuillocheLine from "../workspace/GuillocheLine";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

// Login and register share the Catat blue field (top on phones, left half on
// desktop) and a paper form area.
export default function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div data-tab="catat" className="min-h-dvh bg-surface text-ink lg:grid lg:grid-cols-2">
      <div className="on-field flex flex-col gap-6 bg-field px-5 pb-8 pt-4 text-on-accent lg:sticky lg:top-0 lg:h-dvh lg:px-14 lg:py-12">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2.5 text-lg font-extrabold tracking-tight [font-variation-settings:'wdth'_112]">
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
          <Link
            href="/"
            className="-mr-2 inline-flex h-11 items-center gap-2 rounded-control px-2 text-sm font-semibold hover:bg-white/15"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            Kembali ke Beranda
          </Link>
        </div>
        <div className="flex max-w-md flex-col gap-3 lg:my-auto">
          <h1 className="text-3xl font-bold leading-tight lg:text-4xl">{title}</h1>
          <p className="text-base text-on-accent-muted lg:text-lg">{subtitle}</p>
          <GuillocheLine fill={1} className="mt-3 text-on-accent" />
        </div>
      </div>
      <main className="flex justify-center px-5 py-8 lg:items-center lg:px-14">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}

export const authInputClass =
  "h-12 w-full rounded-control border-[1.5px] border-line-strong bg-surface-raised px-4 text-base text-ink outline-none focus:border-accent-catat";
export const authLabelClass = "mb-1.5 block text-sm font-semibold text-ink";
export const authPrimaryButton =
  "h-12 w-full rounded-control bg-accent-catat text-base font-semibold text-on-accent hover:bg-accent-catat-deep";
