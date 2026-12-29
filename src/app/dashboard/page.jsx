
"use client";

import { useEffect } from "react";
import Image from "next/image";
import Topbar from "@/components/dashboard/Topbar";
import BuyerDashboard from "@/components/dashboard/BuyerDashboard";
import SellerDashboard from "@/components/dashboard/SellerDashboard";
import axios from "@/lib/axios";
import { useAuthStore } from "@/store/authStore";

export default function DashboardPage() {
  const { user, setUser } = useAuthStore();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await axios.get("/api/auth/me");
        setUser(response.data.data);
      } catch (error) {
        console.log("Failed to fetch user", error);
      }
    };

    if (!user) {
      fetchUser();
    }
  }, [user, setUser]);

  if (!user) {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#F8FAFF] px-6">

        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-blue-200/30 blur-3xl" />
        <div className="absolute -bottom-40 -right-32 h-96 w-96 rounded-full bg-indigo-200/30 blur-3xl" />

        <div className="relative z-10 flex w-full max-w-sm flex-col items-center">

          <div className="relative mb-10 flex h-28 w-28 items-center justify-center">
            <div className="absolute inset-0 animate-ping rounded-full bg-blue-500/10" />
            <div className="absolute inset-0 rounded-full border border-blue-200/60" />

            <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl border border-white bg-white shadow-[0_15px_45px_rgba(0,59,142,0.12)]">
              <Image
                src="/icon.png"
                alt="SnapShop"
                width={72}
                height={72}
                priority
                className="h-16 w-16 object-contain"
              />
            </div>
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight text-[#0A1A44]">
            Welcome to SnapShop
          </h1>

          <p className="mt-2 text-center text-sm text-slate-500">
            Getting everything ready for you...
          </p>

          <div className="mt-10 w-full">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-400">
                Loading your account
              </span>
              <span className="text-xs font-semibold text-[#003B8E]">
                Please wait
              </span>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-blue-100">
              <div className="h-full w-1/3 animate-[loading_1.4s_ease-in-out_infinite] rounded-full bg-gradient-to-r from-[#0057FF] to-[#003B8E]" />
            </div>
          </div>

          <div className="mt-8 flex items-center gap-2 text-xs text-slate-400">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
            Securely connecting to your account
          </div>

          <p className="mt-16 text-[11px] font-medium tracking-widest text-slate-300">
            SNAP IT. LIST IT. SELL IT.
          </p>

        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col">
      <Topbar
        user={user}
        activeRole={user.role}
        onRoleChange={() => {}}
      />

      <div className="flex flex-1">
        <main className="flex-1 bg-slate-100 p-6 overflow-x-hidden">
          {user.role === "BUYER" ? (
            <BuyerDashboard user={user} />
          ) : (
            <SellerDashboard user={user} />
          )}
        </main>
      </div>
    </div>
  );
}
