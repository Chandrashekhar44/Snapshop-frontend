"use client";

import {
  Coins,
  Package,
  Clock,
  Star,
  Store,
  Plus,
  Check,
  X,
  Bell,
  CheckCircle2,
  XCircle,
  PartyPopper,
  ShoppingCart,
  ArrowUpRight,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { registerDeviceToken } from "@/lib/registerDeviceToken";
import { useEffect, useState } from "react";
import axios from "@/lib/axios";
import { useNotificationStore } from "@/store/notification.store";
import {
  useDashboardStore,
  useAutoRefresh,
  loadSellerStats,
  loadSellerHistory,
  applyOrderStatus,
} from "@/store/dashboardStore";

const STATUS = {
  PENDING: {
    label: "Pending",
    pill: "bg-amber-50 text-amber-800 ring-amber-200",
    dot: "bg-amber-500",
    tile: "from-amber-400 to-orange-500",
  },
  ACCEPTED: {
    label: "Accepted",
    pill: "bg-sky-50 text-sky-800 ring-sky-200",
    dot: "bg-sky-500",
    tile: "from-[#1E3A8A] to-[#0A1A44]",
  },
  PACKED: {
    label: "Packed",
    pill: "bg-violet-50 text-violet-800 ring-violet-200",
    dot: "bg-violet-500",
    tile: "from-violet-400 to-purple-600",
  },
  SHIPPED: {
    label: "Shipped",
    pill: "bg-cyan-50 text-cyan-800 ring-cyan-200",
    dot: "bg-cyan-500",
    tile: "from-cyan-400 to-teal-600",
  },
  COMPLETED: {
    label: "Completed",
    pill: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    dot: "bg-emerald-500",
    tile: "from-emerald-400 to-green-600",
  },
  CANCELLED: {
    label: "Cancelled",
    pill: "bg-red-50 text-red-800 ring-red-200",
    dot: "bg-red-500",
    tile: "from-red-400 to-red-600",
  },
};

function StatTile({ label, value, prefix = "", locale = false, icon: Icon, tile }) {
  const shown = Number(value) || 0;
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(10,26,68,0.08)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_12px_30px_-12px_rgba(15,42,107,0.35)] sm:p-5">
      <div
        className={`absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br ${tile} opacity-10 transition duration-500 group-hover:scale-150 group-hover:opacity-20`}
      />
      <div
        className={`relative mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${tile} text-white shadow-md transition duration-300 group-hover:rotate-6 group-hover:scale-110`}
      >
        <Icon className="h-5 w-5" />
      </div>
      <p className="relative text-2xl font-bold tabular-nums tracking-tight text-slate-900 sm:text-3xl">
        {prefix}
        {locale ? shown.toLocaleString("en-IN") : shown}
      </p>
      <p className="relative mt-0.5 text-sm font-medium text-slate-600">{label}</p>
    </div>
  );
}

function Pill({ status }) {
  const s = STATUS[status] || STATUS.PENDING;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${s.pill}`}
    >
      <span className="relative flex h-1.5 w-1.5">
        {status !== "COMPLETED" && status !== "CANCELLED" && (
          <span
            className={`sd-ping absolute inline-flex h-full w-full rounded-full opacity-60 ${s.dot}`}
          />
        )}
        <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${s.dot}`} />
      </span>
      {s.label}
    </span>
  );
}

function StatSkeleton() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="sd-shimmer mb-4 h-10 w-10 rounded-xl" />
      <div className="sd-shimmer mb-2 h-7 w-24 rounded" />
      <div className="sd-shimmer h-3.5 w-20 rounded" />
    </div>
  );
}

function RowSkeleton() {
  return (
    <div className="space-y-3 py-1">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center gap-3 rounded-xl px-2 py-3">
          <div className="sd-shimmer h-11 w-11 rounded-xl" />
          <div className="flex-1 space-y-2">
            <div className="sd-shimmer h-3.5 w-1/2 rounded" />
            <div className="sd-shimmer h-3 w-1/3 rounded" />
          </div>
          <div className="space-y-2">
            <div className="sd-shimmer h-3.5 w-16 rounded" />
            <div className="sd-shimmer h-5 w-20 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyState({ icon: Icon, title, text }) {
  return (
    <div className="sd-rise flex flex-col items-center justify-center gap-3 py-12 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-100 to-blue-100 text-[#0F2A6B]">
        <Icon className="h-7 w-7" />
      </div>
      <div>
        <p className="text-sm font-semibold text-slate-800">{title}</p>
        <p className="mt-1 text-xs text-slate-500">{text}</p>
      </div>
    </div>
  );
}

function ErrorState({ title }) {
  return (
    <div className="sd-rise flex flex-col items-center justify-center gap-2 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-500">
        <XCircle className="h-6 w-6" />
      </div>
      <p className="text-sm font-semibold text-red-600">{title}</p>
      <p className="text-xs text-slate-500">Please try again later.</p>
    </div>
  );
}

export default function SellerDashboard({ user }) {
  const {
    notificationsEnabled,
    setNotificationsEnabled,
    checked,
    setChecked,
  } = useNotificationStore();

  // Saved data shows at once; it is refreshed in the background
  const { stats: savedStats, pending, history, statsFailed, historyFailed } = useDashboardStore();
  useAutoRefresh(loadSellerStats);
  useAutoRefresh(loadSellerHistory);

  const stats = savedStats ?? {
    totalRevenue: 0,
    activeListings: 0,
    newOrders: 0,
    completedOrders: 0,
  };
  const pendingStats = pending ?? [];
  const orderHistory = history ?? [];

  // Loaders and errors only appear when there is nothing saved to show
  const statsLoading = savedStats === null && !statsFailed;
  const pendingLoading = pending === null && !statsFailed;
  const historyLoading = history === null && !historyFailed;
  const pendingError = pending === null && statsFailed;
  const historyError = history === null && historyFailed;

  const [updatingId, setUpdatingId] = useState(null);
  const [actionError, setActionError] = useState("");

  const checkingNotification = !checked;

  const router = useRouter();

  const handlerPush = () => {
    router.push("/sellerListingDashboard");
  };

  useEffect(() => {
    if (checked) return;

    const checkNotificationStatus = async () => {
      try {
        if (Notification.permission !== "granted") {
          setNotificationsEnabled(false);
          return;
        }

        const response = await axios.get("/api/notifications/status", {
          withCredentials: true,
        });

        setNotificationsEnabled(response.data.enabled);
      } catch (error) {
        console.error(error);
        setNotificationsEnabled(false);
      } finally {
        setChecked(true);
      }
    };

    checkNotificationStatus();
  }, [checked, setNotificationsEnabled, setChecked]);

  const enableNotification = async () => {
    try {
      const success = await registerDeviceToken();

      if (success) {
        setNotificationsEnabled(true);
        setChecked(true);
      }
    } catch (error) {
      console.error("Enable notification failed", error);
    }
  };

  const updateOrderStatus = async (order, newStatus) => {
    if (updatingId !== null) return;

    if (newStatus === "CANCELLED") {
      const confirmed = window.confirm(
        `Cancel order #${order.id}? This can't be undone.`
      );
      if (!confirmed) return;
    }

    try {
      setUpdatingId(order.id);
      setActionError("");

      await axios.patch(
        `/api/products/orders/${order.id}/status`,
        { status: newStatus },
        { withCredentials: true }
      );

      applyOrderStatus(order, newStatus);
      loadSellerStats();
      loadSellerHistory();
    } catch (error) {
      console.error("Failed to update order status:", error);
      setActionError(
        error.response?.data?.message ??
          `Failed to mark order #${order.id} as ${newStatus.toLowerCase()}`
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const firstName = (user?.username || "User").split(" ")[0];
  const waiting = pendingStats.length;

  return (
    <div className="sd-root mx-auto w-full max-w-6xl">
      <style>{`
        @keyframes sd-rise { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
        @keyframes sd-shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
        @keyframes sd-drift { 0%,100% { transform: translate(0,0) scale(1); } 50% { transform: translate(24px,-18px) scale(1.12); } }
        @keyframes sd-ping { 75%,100% { transform: scale(2.4); opacity: 0; } }
        @keyframes sd-spin { to { transform: rotate(360deg); } }
        .sd-rise { animation: sd-rise .5s cubic-bezier(.22,1,.36,1) both; }
        .sd-ping { animation: sd-ping 1.6s cubic-bezier(0,0,.2,1) infinite; }
        .sd-drift { animation: sd-drift 14s ease-in-out infinite; }
        .sd-drift-slow { animation: sd-drift 20s ease-in-out infinite reverse; }
        .sd-spin { animation: sd-spin .8s linear infinite; }
        .sd-shimmer {
          background: linear-gradient(90deg, #eef1f7 25%, #dfe5f1 50%, #eef1f7 75%);
          background-size: 200% 100%;
          animation: sd-shimmer 1.4s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .sd-root *, .sd-root *::before, .sd-root *::after {
            animation: none !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

      <div className="sd-rise relative mb-6 overflow-hidden rounded-3xl bg-gradient-to-br from-[#050B1F] via-[#0A1A44] to-[#1E3A8A] p-5 text-white shadow-xl shadow-blue-950/30 sm:p-8">
        <div className="sd-drift pointer-events-none absolute -right-10 -top-16 h-64 w-64 rounded-full bg-blue-500/30 blur-3xl" />
        <div className="sd-drift-slow pointer-events-none absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-blue-300/25 blur-3xl" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
            backgroundSize: "22px 22px",
          }}
        />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold text-white ring-1 ring-inset ring-white/15 backdrop-blur">
              <Store className="h-3.5 w-3.5" /> Seller account
            </span>
            <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Welcome back, {firstName}
            </h1>
            <p className="mt-2 text-sm text-white/90 sm:text-base">
              {pendingLoading
                ? "Checking your order queue…"
                : pendingError
                ? "Couldn't load your order queue."
                : waiting > 0
                ? `${waiting} ${waiting === 1 ? "order is" : "orders are"} waiting for you to fulfil.`
                : "You're all caught up. New orders will show up here."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {checkingNotification ? (
              <div className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm font-medium text-white/80 ring-1 ring-inset ring-white/20 backdrop-blur">
                <span className="sd-spin h-3.5 w-3.5 rounded-full border-2 border-white/30 border-t-white" />
                Checking…
              </div>
            ) : notificationsEnabled ? (
              <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-400/20 px-4 py-3 text-sm font-semibold text-emerald-100 ring-1 ring-inset ring-emerald-300/40 backdrop-blur">
                <CheckCircle2 className="h-4 w-4" /> Notifications enabled
              </div>
            ) : (
              <button
                onClick={enableNotification}
                className="group inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm font-semibold text-white ring-1 ring-inset ring-white/20 backdrop-blur transition duration-300 hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Bell className="h-4 w-4 transition duration-300 group-hover:rotate-12" />
                Enable notifications
              </button>
            )}

            <button
              onClick={handlerPush}
              className="group inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-[#0A1A44] shadow-lg shadow-black/30 transition duration-300 hover:-translate-y-0.5 hover:bg-blue-50 hover:shadow-black/40 active:translate-y-0 active:scale-[0.97] focus:outline-none focus-visible:ring-4 focus-visible:ring-white/60"
            >
              <Plus className="h-4 w-4 transition duration-300 group-hover:rotate-90" />
              Add listing
              <ArrowUpRight className="h-4 w-4 transition duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {statsLoading ? (
          <>
            <StatSkeleton />
            <StatSkeleton />
            <StatSkeleton />
            <StatSkeleton />
          </>
        ) : (
          <>
            <div className="sd-rise" style={{ animationDelay: "60ms" }}>
              <StatTile
                label="Total revenue"
                value={stats.totalRevenue ?? 0}
                prefix="₹"
                locale
                icon={Coins}
                tile="from-[#1E3A8A] to-[#0A1A44]"
              />
            </div>
            <div className="sd-rise" style={{ animationDelay: "120ms" }}>
              <StatTile
                label="Active listings"
                value={stats.activeListings}
                icon={Package}
                tile="from-sky-400 to-blue-600"
              />
            </div>
            <div className="sd-rise" style={{ animationDelay: "180ms" }}>
              <StatTile
                label="New orders"
                value={stats.newOrders}
                icon={Clock}
                tile="from-amber-400 to-orange-500"
              />
            </div>
            <div className="sd-rise" style={{ animationDelay: "240ms" }}>
              <StatTile
                label="Completed orders"
                value={stats.completedOrders}
                icon={Star}
                tile="from-emerald-400 to-green-600"
              />
            </div>
          </>
        )}
      </div>

      {actionError && (
        <div className="sd-rise mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          <XCircle className="h-4 w-4 flex-shrink-0" />
          {actionError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div
          className="sd-rise rounded-3xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(10,26,68,0.08)] sm:p-6"
          style={{ animationDelay: "300ms" }}
        >
          <div className="mb-4">
            <p className="text-lg font-bold text-slate-900">Orders to fulfil</p>
            <p className="text-xs text-slate-500">Pending &amp; active orders waiting on you</p>
          </div>

          {pendingLoading ? (
            <RowSkeleton />
          ) : pendingError ? (
            <ErrorState title="Failed to load orders" />
          ) : pendingStats.length === 0 ? (
            <EmptyState
              icon={PartyPopper}
              title="You're all caught up"
              text="New and active orders will show up here."
            />
          ) : (
            <div className="-mx-1 space-y-2 sm:-mx-2 sm:space-y-1">
              {pendingStats.map((o, i) => {
                const isUpdating = updatingId === o.id;
                const s = STATUS[o.status] || STATUS.ACCEPTED;
                const canOpenProduct = Boolean(o.productId);

                return (
                  <div
                    key={o.id}
                    className={`sd-rise group rounded-2xl border border-slate-100 px-3 py-3.5 transition duration-300 hover:bg-gradient-to-r hover:from-blue-50/80 hover:to-transparent sm:border-transparent ${
                      isUpdating ? "opacity-60" : ""
                    }`}
                    style={{ animationDelay: `${i * 70}ms` }}
                  >
                    <div
                      onClick={() => canOpenProduct && router.push(`/product/${o.productId}`)}
                      className={`flex items-start gap-3 sm:items-center sm:gap-3.5 ${
                        canOpenProduct ? "cursor-pointer" : ""
                      }`}
                    >
                      {o.productImage ? (
                        <img
                          src={o.productImage}
                          alt={o.name}
                          className="h-12 w-12 flex-shrink-0 rounded-2xl border border-slate-200 bg-slate-100 object-cover shadow-sm transition duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div
                          className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${s.tile} text-white shadow-md transition duration-300 group-hover:-rotate-6 group-hover:scale-105`}
                        >
                          <Package className="h-5 w-5" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900 group-hover:text-[#0F2A6B]">
                          {o.name}
                        </p>

                        <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500">
                          <span className="font-medium text-slate-600">
                            {o.Buyer?.User?.username ?? "Unknown Buyer"}
                          </span>
                          <span className="text-slate-300">|</span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-600">
                            #{o.id}
                          </span>
                        </p>

                        <p className="mt-0.5 truncate text-xs text-slate-400">
                          Qty: {o.quantity} | {new Date(o.createdAt).toLocaleDateString()}
                        </p>
                      </div>

                      <div className="flex flex-shrink-0 flex-col items-end gap-1.5">
                        <p className="text-sm font-bold tabular-nums text-slate-900">
                          ₹{o.price?.toLocaleString("en-IN") ?? "N/A"}
                        </p>

                        <Pill status={o.status} />
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2 pl-0 sm:pl-[3.75rem]">
                      {o.status === "PENDING" && (
                        <button
                          onClick={() => updateOrderStatus(o, "ACCEPTED")}
                          disabled={updatingId !== null}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2A6B] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition duration-300 hover:-translate-y-0.5 hover:bg-[#1E3A8A] active:translate-y-0 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {isUpdating ? (
                            <span className="sd-spin h-3.5 w-3.5 rounded-full border-2 border-white/40 border-t-white" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          )}
                          {isUpdating ? "Updating..." : "Accept order"}
                        </button>
                      )}

                      {o.status === "ACCEPTED" && (
                        <button
                          onClick={() => updateOrderStatus(o, "PACKED")}
                          disabled={updatingId !== null}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition duration-300 hover:-translate-y-0.5 hover:bg-violet-700 active:translate-y-0 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <Package className="h-3.5 w-3.5" />
                          {isUpdating ? "Updating..." : "Mark packed"}
                        </button>
                      )}

                      {o.status === "PACKED" && (
                        <button
                          onClick={() => updateOrderStatus(o, "SHIPPED")}
                          disabled={updatingId !== null}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition duration-300 hover:-translate-y-0.5 hover:bg-cyan-700 active:translate-y-0 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <ShoppingCart className="h-3.5 w-3.5" />
                          {isUpdating ? "Updating..." : "Mark shipped"}
                        </button>
                      )}

                      {o.status !== "PENDING" && (
                        <button
                          onClick={() => updateOrderStatus(o, "COMPLETED")}
                          disabled={updatingId !== null}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-emerald-600/30 transition duration-300 hover:-translate-y-0.5 hover:bg-emerald-700 active:translate-y-0 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
                        >
                          {isUpdating ? (
                            <span className="sd-spin h-3.5 w-3.5 rounded-full border-2 border-white/40 border-t-white" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          )}
                          {isUpdating
                            ? "Updating..."
                            : o.status === "SHIPPED"
                              ? "Mark delivered"
                              : "Completed"}
                        </button>
                      )}

                      <button
                        onClick={() => updateOrderStatus(o, "CANCELLED")}
                        disabled={updatingId !== null}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-red-600 ring-1 ring-inset ring-red-200 transition duration-300 hover:-translate-y-0.5 hover:bg-red-600 hover:text-white hover:ring-red-600 active:translate-y-0 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 disabled:hover:bg-white disabled:hover:text-red-600"
                      >
                        <X className="h-3.5 w-3.5" />
                        {o.status === "PENDING" ? "Decline" : "Cancel"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div
          className="sd-rise rounded-3xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(10,26,68,0.08)] sm:p-6"
          style={{ animationDelay: "360ms" }}
        >
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-lg font-bold text-slate-900">Order history</p>
              <p className="text-xs text-slate-500">Completed and cancelled</p>
            </div>

            <span className="min-w-[1.75rem] rounded-full bg-gradient-to-r from-[#0F2A6B] to-[#0A1A44] px-2.5 py-1 text-center text-xs font-bold text-white">
              {orderHistory.length}
            </span>
          </div>

          {historyLoading ? (
            <RowSkeleton />
          ) : historyError ? (
            <ErrorState title="Failed to load order history" />
          ) : orderHistory.length === 0 ? (
            <EmptyState
              icon={ShoppingCart}
              title="No finished orders yet"
              text="Completed and cancelled orders will appear here."
            />
          ) : (
            <div className="flex max-h-[620px] flex-col gap-2 overflow-y-auto pr-1">
              {orderHistory.map((o, i) => {
                const cancelled = o.status === "CANCELLED";
                const canOpenProduct = Boolean(o.productId);

                return (
                  <div
                    key={o.id}
                    onClick={() => canOpenProduct && router.push(`/product/${o.productId}`)}
                    className={`sd-rise group flex items-center gap-3 overflow-hidden rounded-xl border-l-4 px-3 py-3 transition duration-300 hover:translate-x-0.5 hover:shadow-md ${
                      cancelled
                        ? "border-l-red-500 bg-red-50/70"
                        : "border-l-emerald-500 bg-slate-50"
                    } ${canOpenProduct ? "cursor-pointer" : ""}`}
                    style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}
                  >
                    {o.productImage ? (
                      <img
                        src={o.productImage}
                        alt={o.name}
                        className="h-11 w-11 flex-shrink-0 rounded-xl border border-slate-200 bg-white object-cover shadow-sm transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div
                        className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl text-white shadow-sm transition duration-300 group-hover:scale-105 ${
                          cancelled
                            ? "bg-gradient-to-br from-red-400 to-red-600"
                            : "bg-gradient-to-br from-[#1E3A8A] to-[#0A1A44]"
                        }`}
                      >
                        {cancelled ? (
                          <XCircle className="h-5 w-5" />
                        ) : (
                          <Package className="h-5 w-5" />
                        )}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <p
                        className={`truncate text-sm font-semibold ${
                          cancelled ? "text-red-900 line-through" : "text-slate-900"
                        }`}
                      >
                        {o.name}
                      </p>

                      <p className="truncate text-xs text-slate-500">
                        {o.Buyer?.User?.username ?? "Unknown Buyer"}
                      </p>

                      <p className="truncate text-xs text-slate-400">
                        #{o.id} | Qty: {o.quantity} | {new Date(o.createdAt).toLocaleDateString()}
                      </p>
                    </div>

                    <div className="flex flex-shrink-0 flex-col items-end gap-1">
                      <p
                        className={`text-sm font-bold tabular-nums ${
                          cancelled ? "text-red-600" : "text-[#0F2A6B]"
                        }`}
                      >
                        ₹{o.price?.toLocaleString("en-IN") ?? "N/A"}
                      </p>

                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                          cancelled
                            ? "bg-red-100 text-red-700 ring-red-200"
                            : "bg-emerald-50 text-emerald-700 ring-emerald-200"
                        }`}
                      >
                        {cancelled ? (
                          <XCircle className="h-3 w-3" />
                        ) : (
                          <CheckCircle2 className="h-3 w-3" />
                        )}
                        {o.status}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}