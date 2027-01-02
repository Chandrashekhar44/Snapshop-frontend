"use client";

import { Thread } from "@/types/inbox";
import axios from "@/lib/axios";
import {
  Bell,
  Gift,
  Headphones,
  MessageCircle,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Zap,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { CSSProperties, useCallback, useEffect, useState } from "react";
import NotificationDrawer from "../notificationDrawer";
import { useCartStore } from "@/store/cartStore";
import Image from "next/image";

type User = {
  username: string;
};

type TopbarProps = {
  user: User;
  activeRole: "buyer" | "seller";
  onRoleChange: (role: "buyer" | "seller") => void;
};

const SPARKS = [
  { x: "-20px", y: "-16px", color: "bg-blue-900" },
  { x: "20px", y: "-16px", color: "bg-slate-900" },
  { x: "-26px", y: "2px", color: "bg-blue-500" },
  { x: "26px", y: "2px", color: "bg-slate-400" },
  { x: "-12px", y: "20px", color: "bg-blue-700" },
  { x: "14px", y: "20px", color: "bg-sky-300" },
];

export default function Topbar({ user, activeRole, onRoleChange }: TopbarProps) {
  const router = useRouter();

  const [threads, setThreads] = useState<Thread[]>([]);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [hasUnreadNotification, setHasUnreadNotification] = useState(false);
  const isBuyer = String(activeRole).toUpperCase() === "BUYER";
  const cartCount = useCartStore((s) => s.itemCount);
  const fetchCartCount = useCartStore((s) => s.fetchCartCount);

  useEffect(() => {
    if (isBuyer) {
      fetchCartCount();
    }
  }, [isBuyer, fetchCartCount]);

  useEffect(() => {
    const fetchThreads = async () => {
      try {
        const sellerId = localStorage.getItem("userId");

        const response = await axios.get(`/api/messages/seller/${sellerId}`);

        setThreads(response.data);
      } catch (error) {
        console.error("Error fetching threads:", error);
      }
    };

    fetchThreads();
  }, []);

  const checkUnreadNotifications = useCallback(async () => {
    try {
      const res = await axios.get("/api/notifications");

      const list = res.data?.data?.notifications;

      const hasUnread = Array.isArray(list)
        ? list.some((notification: any) => !notification.isRead)
        : false;

      setHasUnreadNotification(hasUnread);
    } catch (error) {
      console.error("Error fetching notifications:", error);
    }
  }, []);

  useEffect(() => {
    checkUnreadNotifications();
  }, [checkUnreadNotifications]);

  const messageUnreadCount = threads.filter((thread) => thread.unread > 0).length;

  const messagingHandle = () => {
    router.push("/inbox");
  };

  const getInitials = (name: string) => {
    const names = name.trim().split(/\s+/);

    if (names.length === 1) {
      return names[0].charAt(0).toUpperCase();
    }

    return (names[0][0] + names[1][0]).toUpperCase();
  };

  const profileHandler = () => {
    router.push("/profileSettings");
  };

  const iconButton =
    "group relative flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-600 shadow-sm ring-1 ring-inset ring-slate-200 transition duration-300 hover:-translate-y-0.5 hover:bg-[#0F2A6B] hover:text-white hover:ring-[#0F2A6B] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 active:translate-y-0 active:scale-95";

  return (
    <header className="relative flex flex-shrink-0 items-center justify-between border-b border-slate-200 bg-gradient-to-r from-white via-slate-50 to-blue-50/70 px-4 py-3 shadow-sm shadow-slate-200/70 sm:px-6">
      <style>{`
        @keyframes tb-drop {
          0% { opacity: 0; transform: translate(var(--dx), -32px) rotate(var(--rot)) scale(1); }
          3% { opacity: 1; }
          8% { opacity: 1; transform: translate(0, -16px) rotate(0deg) scale(1); }
          10% { opacity: 1; transform: translate(0, 4px) rotate(0deg) scale(0.7); }
          11%, 100% { opacity: 0; transform: translate(0, 4px) rotate(0deg) scale(0.4); }
        }
        @keyframes tb-bag {
          0%, 10.2% { transform: scale(1, 1) rotate(0deg); }
          11.4% { transform: scale(1.1, 0.84) rotate(0deg); }
          13.2% { transform: scale(0.95, 1.07) rotate(0deg); }
          14.8%, 16.2% { transform: scale(1, 1) rotate(0deg); }
          17.4% { transform: scale(1.1, 0.84) rotate(0deg); }
          19.2% { transform: scale(0.95, 1.07) rotate(0deg); }
          20.8%, 22.1% { transform: scale(1, 1) rotate(0deg); }
          23.4% { transform: scale(1.12, 0.82) rotate(0deg); }
          27% { transform: scale(1.2, 1.2) rotate(-8deg); }
          32%, 100% { transform: scale(1, 1) rotate(0deg); }
        }
        @keyframes tb-spark {
          0%, 25% { opacity: 0; transform: translate(0, 0) scale(0.3); }
          27% { opacity: 1; }
          35%, 100% { opacity: 0; transform: translate(var(--sx), var(--sy)) scale(1); }
        }
        @keyframes tb-word {
          0%, 26% { opacity: 0; transform: translateX(-24px) scale(0.9); }
          32% { opacity: 1; transform: translateX(3px) scale(1.04); }
          35%, 92% { opacity: 1; transform: translateX(0) scale(1); }
          97%, 100% { opacity: 0; transform: translateX(-12px) scale(0.95); }
        }
        @keyframes tb-swoosh {
          0%, 33% { opacity: 1; transform: scaleX(0); }
          41% { opacity: 1; transform: scaleX(1); }
          55%, 100% { opacity: 0; transform: scaleX(1); }
        }
        @keyframes tb-zap {
          0%, 26% { transform: scale(0) rotate(-40deg); }
          30% { transform: scale(1.5) rotate(10deg); }
          34%, 96% { transform: scale(1) rotate(0deg); }
          99%, 100% { transform: scale(0) rotate(-40deg); }
        }
        .tb-cycle { animation-duration: 12s; animation-iteration-count: infinite; animation-timing-function: ease-in-out; }
        .tb-item { animation-name: tb-drop; animation-timing-function: cubic-bezier(.5, 0, .9, .45); animation-fill-mode: both; }
        .tb-bag { animation-name: tb-bag; transform-origin: 50% 100%; }
        .tb-spark { animation-name: tb-spark; animation-timing-function: ease-out; }
        .tb-word { animation-name: tb-word; animation-fill-mode: both; }
        .tb-swoosh { animation-name: tb-swoosh; transform-origin: left center; animation-timing-function: ease-out; }
        .tb-zap { animation-name: tb-zap; animation-fill-mode: both; }
        @media (prefers-reduced-motion: reduce) {
          .tb-item, .tb-spark, .tb-swoosh { display: none !important; }
          .tb-bag, .tb-word, .tb-zap { animation: none !important; opacity: 1 !important; transform: none !important; }
        }
      `}</style>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-blue-900/40 to-transparent" />

      <button
        onClick={() => router.push("/")}
        className="group relative rounded-2xl px-2 py-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
        aria-label="SnapShop home"
      >
        <div className="relative flex items-center gap-3">
          <div className="relative h-10 w-10 transition duration-300 group-hover:-rotate-6 group-hover:scale-105">
            <span
              className="tb-cycle tb-item absolute left-1/2 top-0 z-0 -ml-3 flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-blue-900 shadow ring-1 ring-white"
              style={{ animationDelay: "0.2s", "--dx": "-10px", "--rot": "-22deg" } as CSSProperties}
            >
              <Gift className="h-3.5 w-3.5" />
            </span>
            <span
              className="tb-cycle tb-item absolute left-1/2 top-0 z-0 -ml-3 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-white shadow ring-1 ring-white"
              style={{ animationDelay: "0.9s", "--dx": "9px", "--rot": "18deg" } as CSSProperties}
            >
              <Shirt className="h-3.5 w-3.5" />
            </span>
            <span
              className="tb-cycle tb-item absolute left-1/2 top-0 z-0 -ml-3 flex h-6 w-6 items-center justify-center rounded-full bg-blue-50 text-blue-700 shadow ring-1 ring-white"
              style={{ animationDelay: "1.6s", "--dx": "0px", "--rot": "-12deg" } as CSSProperties}
            >
              <Headphones className="h-3.5 w-3.5" />
            </span>

            <div className="tb-cycle tb-bag relative z-10 flex h-full w-full items-center justify-center rounded-xl bg-gradient-to-br from-[#1E3A8A] via-[#0F2A6B] to-[#0A1A44] shadow-lg shadow-blue-900/40">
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
            </div>

            <div className="pointer-events-none absolute left-1/2 top-1/2 z-20 h-0 w-0">
              {SPARKS.map((s, i) => (
                <span
                  key={i}
                  className={`tb-cycle tb-spark absolute -ml-[3px] -mt-[3px] h-1.5 w-1.5 rounded-full ${s.color}`}
                  style={{ "--sx": s.x, "--sy": s.y } as CSSProperties}
                />
              ))}
            </div>
          </div>

          <div className="relative">
            <span className="tb-cycle tb-word block text-lg font-bold tracking-tight text-slate-950">
              Snap
              <span className="bg-gradient-to-r from-[#0F2A6B] to-blue-600 bg-clip-text text-transparent">
                Shop
              </span>
            </span>
            <span className="tb-cycle tb-swoosh absolute -bottom-0.5 left-0 right-0 h-[3px] rounded-full bg-gradient-to-r from-slate-900 via-[#0F2A6B] to-blue-500" />
          </div>
        </div>
      </button>

      <div className="flex items-center gap-2.5 sm:gap-3">
        {isBuyer && (
          <button
            onClick={() => router.push("/cart")}
            className={iconButton}
            aria-label="Cart"
          >
            <ShoppingCart className="h-5 w-5 transition duration-300 group-hover:scale-110" />
            {cartCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-[19px] min-w-[19px] items-center justify-center rounded-full bg-gradient-to-br from-[#0F2A6B] to-[#0A1A44] px-1 text-[10px] font-bold text-white shadow-md ring-2 ring-white">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </button>
        )}

        <button
          onClick={() => setNotificationOpen(true)}
          className={iconButton}
          aria-label="Notifications"
        >
          <Bell className="h-5 w-5 origin-top transition duration-300 group-hover:rotate-[14deg]" />

          {hasUnreadNotification && (
            <span className="absolute right-2 top-2 flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75 motion-safe:animate-ping" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full border-2 border-white bg-rose-500" />
            </span>
          )}
        </button>

        <NotificationDrawer
          open={notificationOpen}
          onClose={() => {
            setNotificationOpen(false);
            checkUnreadNotifications();
          }}
          onUnreadChange={setHasUnreadNotification}
        />

        <button
          className={iconButton}
          aria-label="Messages"
          onClick={messagingHandle}
        >
          <MessageCircle className="h-5 w-5 transition duration-300 group-hover:scale-110" />

          {messageUnreadCount > 0 && (
            <span className="absolute -right-1.5 -top-1.5 flex h-[19px] min-w-[19px] items-center justify-center rounded-full bg-gradient-to-br from-red-500 to-red-600 px-1 text-[10px] font-bold text-white shadow-md ring-2 ring-white">
              {messageUnreadCount > 99 ? "99+" : messageUnreadCount}
            </span>
          )}
        </button>

        <div className="mx-1 hidden h-6 w-px bg-slate-200 sm:block" />

        <button
          onClick={profileHandler}
          aria-label="Profile settings"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#1E3A8A] to-[#0A1A44] text-sm font-bold text-white shadow-lg shadow-blue-900/40 ring-2 ring-white transition duration-300 hover:scale-110 hover:ring-blue-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-300 active:scale-95"
        >
          {getInitials(user.username)}
        </button>
      </div>
    </header>
  );
}