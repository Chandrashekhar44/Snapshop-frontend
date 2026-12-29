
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
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFF]">
        <div className="flex flex-col items-center">

          <div className="relative flex h-24 w-24 items-center justify-center">
            <div className="absolute inset-0 rounded-full border-[3px] border-blue-100" />

            <div className="absolute inset-0 animate-spin rounded-full border-[3px] border-transparent border-t-[#0057FF] border-r-[#003B8E]" />

            <Image
              src="/icon.png"
              alt="SnapShop"
              width={54}
              height={54}
              priority
              className="h-14 w-14 object-contain"
            />
          </div>

          <h2 className="mt-6 text-lg font-bold tracking-tight text-[#0A1A44]">
            Loading your account
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Please wait while we get things ready.
          </p>

          <div className="mt-5 flex gap-1.5">
            {[0, 1, 2].map((item) => (
              <span
                key={item}
                className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0057FF]"
                style={{ animationDelay: `${item * 150}ms` }}
              />
            ))}
          </div>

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
