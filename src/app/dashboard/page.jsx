"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Topbar from "@/components/dashboard/Topbar";
import BuyerDashboard from "@/components/dashboard/BuyerDashboard";
import SellerDashboard from "@/components/dashboard/SellerDashboard";
import axios from "@/lib/axios";
import { useAuthStore } from "@/store/authStore";

function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-slate-950 flex flex-col">
      {/* Topbar Skeleton */}
      <header className="h-16 border-b border-slate-800 bg-slate-950 px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative h-8 w-8 overflow-hidden rounded-lg bg-slate-800 flex items-center justify-center">
            <Image
              src="/icon.png"
              alt="SnapShop"
              width={24}
              height={24}
              priority
              className="h-5 w-5 object-contain opacity-90"
            />
          </div>
          <div className="h-4 w-28 animate-pulse rounded-md bg-slate-800" />
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden sm:block h-8 w-48 animate-pulse rounded-lg bg-slate-800/80" />
          <div className="h-8 w-8 animate-pulse rounded-full bg-slate-800" />
          <div className="h-9 w-9 animate-pulse rounded-full bg-slate-700" />
        </div>
      </header>

      {/* Main Content Skeleton */}
      <main className="flex-1 bg-slate-100 p-6 overflow-x-hidden">
        <div className="mx-auto max-w-7xl space-y-6">
          {/* Header Row */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-2">
              <div className="h-7 w-56 animate-pulse rounded-lg bg-slate-200" />
              <div className="h-4 w-72 animate-pulse rounded-md bg-slate-200/80" />
            </div>
            <div className="h-10 w-36 animate-pulse rounded-lg bg-slate-200" />
          </div>

          {/* Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div className="h-4 w-24 animate-pulse rounded bg-slate-200" />
                  <div className="h-9 w-9 animate-pulse rounded-lg bg-slate-100" />
                </div>
                <div className="mt-4 h-7 w-28 animate-pulse rounded-md bg-slate-200" />
                <div className="mt-2 h-3 w-20 animate-pulse rounded bg-slate-100" />
              </div>
            ))}
          </div>

          {/* Main Grid (Chart / List + Sidebar Card) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="h-5 w-40 animate-pulse rounded bg-slate-200" />
                <div className="h-8 w-24 animate-pulse rounded-lg bg-slate-100" />
              </div>
              <div className="h-64 w-full animate-pulse rounded-lg bg-slate-100" />
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <div className="h-5 w-32 animate-pulse rounded bg-slate-200" />
              <div className="space-y-4 pt-2">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="h-10 w-10 shrink-0 animate-pulse rounded-lg bg-slate-100" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 w-3/4 animate-pulse rounded bg-slate-200" />
                      <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function DashboardPage() {
  const { user, setUser } = useAuthStore();
  const [error, setError] = useState(false);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await axios.get("/api/auth/me");
        setUser(response.data.data);
      } catch (err) {
        console.log("Failed to fetch user", err);
        setError(true);
      }
    };

    if (!user) {
      fetchUser();
    }
  }, [user, setUser]);

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 p-6">
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">
            Could not load your account
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            Something went wrong while fetching your profile.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="mt-5 w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!user) {
    return <DashboardSkeleton />;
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