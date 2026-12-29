"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft, MessageCircle, ShoppingBag, Store, User } from "lucide-react";
import Image from "next/image";

type Props = {
  backHref?: string;
  backLabel?: string;
  title?: string;
};

export default function ShopsHeader({
  backHref = "/dashboard",
  backLabel = "Dashboard",
  title,
}: Props) {
  const router = useRouter();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => router.push(backHref)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-blue-300 hover:bg-blue-50 hover:text-[#0F2A6B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{backLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => router.push("/")}
            className="hidden items-center gap-2 focus:outline-none sm:flex"
            aria-label="SnapShop home"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#1E3A8A] to-[#0A1A44] shadow-sm">
              <div className="flex items-center">
                              <Image
                                src="/logo.png"
                                alt="SnapShop"
                                width={160}
                                height={55}
                                priority
                                className="h-10 w-auto object-contain"
                              />
                            </div>
            </span>
            <span className="text-base font-black tracking-[-0.03em] text-[#050B1F]">
              Snap<span className="text-[#1E3A8A]">Shop</span>
            </span>
          </button>

          {title && (
            <>
              <span className="hidden h-5 w-px bg-slate-200 sm:block" />
              <span className="truncate text-sm font-bold text-slate-800">{title}</span>
            </>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => router.push("/shops")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-blue-50 hover:text-[#0F2A6B]"
          >
            <Store className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Nearby Shops</span>
          </button>

          <button
            type="button"
            onClick={() => router.push("/inbox")}
            aria-label="Inbox"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-blue-300 hover:bg-[#0A1A44] hover:text-white"
          >
            <MessageCircle className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => router.push("/profileSettings")}
            aria-label="Profile settings"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#1E3A8A] to-[#0A1A44] text-white shadow-sm transition hover:scale-105"
          >
            <User className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
