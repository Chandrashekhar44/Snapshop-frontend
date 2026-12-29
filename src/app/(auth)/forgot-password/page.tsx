"use client";

import Link from "next/link";
import { ArrowLeft, KeyRound, Store } from "lucide-react";
import Image from "next/image";

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-12">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-900/5">
        <div className="mb-6 flex items-center gap-2.5 text-lg font-bold text-slate-900">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#0F2A6B] to-[#0A1A44] text-white">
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
          SnapShop
        </div>

        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-[#0F2A6B]">
          <KeyRound className="h-6 w-6" />
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Reset your password
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          Password reset by email is coming soon. If you&apos;re already signed in, you can
          change your password anytime from{" "}
          <Link href="/profileSettings" className="font-semibold text-[#0F2A6B] hover:underline">
            Profile Settings
          </Link>
          .
        </p>

        <div className="mt-7 flex flex-col gap-3">
          <Link
            href="/sign-in"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0F2A6B] to-[#0A1A44] text-sm font-semibold text-white shadow-md shadow-blue-950/20 transition hover:brightness-110"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Sign in
          </Link>
          <Link
            href="/sign-up"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Create a new account
          </Link>
        </div>
      </div>
    </div>
  );
}
