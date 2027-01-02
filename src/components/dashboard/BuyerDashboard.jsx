"use client";

import { useCallback, useState } from "react";
import { Package, ShoppingBag, BellRing, ShoppingCart } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useDashboardStore,
  useAutoRefresh,
  loadBuyerList,
  loadBuyerActive,
} from "@/store/dashboardStore";

const TABS = [
  { key: "ALL", label: "All" },
  { key: "PENDING", label: "Pending" },
  { key: "ACCEPTED", label: "Accepted" },
  { key: "PACKED", label: "Packed" },
  { key: "SHIPPED", label: "Shipped" },
  { key: "COMPLETED", label: "Completed" },
  { key: "CANCELLED", label: "Cancelled" },
];

const EMPTY_COUNTS = Object.fromEntries(TABS.map((t) => [t.key, 0]));

const STEPS = ["PENDING", "ACCEPTED", "PACKED", "SHIPPED", "COMPLETED"];

const STATUS = {
  PENDING: { label: "Pending", pill: "bg-amber-50 text-amber-800 ring-amber-200" },
  ACCEPTED: { label: "Accepted", pill: "bg-sky-50 text-sky-800 ring-sky-200" },
  PACKED: { label: "Packed", pill: "bg-violet-50 text-violet-800 ring-violet-200" },
  SHIPPED: { label: "Shipped", pill: "bg-cyan-50 text-cyan-800 ring-cyan-200" },
  COMPLETED: { label: "Delivered", pill: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
  CANCELLED: { label: "Cancelled", pill: "bg-rose-50 text-rose-800 ring-rose-200" },
};

const Block = ({ className }) => (
  <div className={`animate-pulse rounded-3xl bg-[#dbeafe] motion-reduce:animate-none ${className}`} />
);

export default function BuyerDashboard({ user }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("ALL");
  const { lists, counts: savedCounts, active, listFailed, activeFailed } = useDashboardStore();

  const refreshList = useCallback(() => loadBuyerList(activeTab), [activeTab]);
  useAutoRefresh(refreshList);
  useAutoRefresh(loadBuyerActive);

  const retry = () => {
    loadBuyerList(activeTab);
    loadBuyerActive();
  };
  const ready = savedCounts !== null && active !== null;
  const orders = lists[activeTab];

  if (!ready) {
    if (listFailed || activeFailed) {
      return (
        <div className="mx-auto max-w-7xl rounded-3xl bg-[#f1f6fd] p-10 text-center text-sm">
          <p className="text-rose-700">Could not load your dashboard. Check your connection and try again.</p>
          <button type="button" onClick={retry} className="mt-3 font-semibold underline">
            Try again
          </button>
        </div>
      );
    }
    return (
      <div role="status" className="mx-auto max-w-7xl space-y-5 rounded-3xl bg-[#f1f6fd] p-4 sm:p-7">
        <span className="sr-only">Loading your dashboard</span>
        <Block className="h-9 w-40" />
        <Block className="h-44" />
        <Block className="h-24" />
        <Block className="h-72" />
      </div>
    );
  }

  const counts = { ...EMPTY_COUNTS, ...savedCounts };
  const firstName = (user?.username || "User").split(" ")[0];
  const price = (o) => (o.price != null ? `₹${o.price.toLocaleString("en-IN")}` : "Awaiting price");
  const linkedShops = new Set(active.map((o) => o.Seller?.id).filter(Boolean));

  const nav = [
    ["Browse products", ShoppingBag, "/productSearch"],
    ["Your cart", ShoppingCart, "/cart"],
    ["Request product", BellRing, "/searchBar"],
  ];
  const stats = [
    ["Total orders", counts.ALL],
    ["Delivered", counts.COMPLETED],
    ["In progress", counts.PENDING + counts.ACCEPTED + counts.PACKED + counts.SHIPPED],
    ["Cancelled", counts.CANCELLED],
  ];

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col overflow-hidden rounded-3xl bg-[#f1f6fd] text-black lg:flex-row">
      <nav className="flex gap-2 overflow-x-auto bg-[#0A1A44] p-3 text-white lg:w-52 lg:shrink-0 lg:flex-col lg:p-4">
        {nav.map(([label, Icon, path]) => (
          <button
            key={label}
            type="button"
            onClick={() => router.push(path)}
            className="flex shrink-0 items-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold hover:bg-white/10"
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </nav>

      <div className="min-w-0 flex-1 space-y-5 p-4 sm:p-7">
        <h1 className="text-2xl font-extrabold sm:text-3xl">Hi {firstName}</h1>

        {active.length > 1 && (
          <p className="text-sm font-semibold">
            {active.length} orders in progress. Swipe or scroll sideways to see them.
          </p>
        )}
        <div className="flex snap-x gap-3 overflow-x-auto pb-1">
          {(active.length ? active : [null]).map((o, index) => {
            const showVisit =
              o?.Seller?.id && active.findIndex((a) => a.Seller?.id === o.Seller.id) === index;
            return (
              <section
                key={o?.id ?? "none"}
                className={`shrink-0 snap-start space-y-6 rounded-3xl bg-[#dbeafe] p-5 sm:p-7 ${
                  active.length > 1 ? "w-[88%]" : "w-full"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div
                    onClick={() => o?.productId && router.push(`/product/${o.productId}`)}
                    className={`flex min-w-0 items-center gap-3 ${
                      o?.productId ? "cursor-pointer" : ""
                    }`}
                  >
                    {o?.productImage && (
                      <img
                        src={o.productImage}
                        alt={o.name}
                        className="h-14 w-14 shrink-0 rounded-2xl border border-white/60 bg-white object-cover shadow-sm"
                      />
                    )}
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-extrabold sm:text-2xl">
                        {o ? o.name : "No parcel on the way"}
                      </h2>
                      <p className="text-xs sm:text-sm">
                        {o
                          ? `Order ORD-${o.id} from ${o.Seller?.shopName || "a seller (not assigned yet)"}, ${price(o)}`
                          : "Your next order will show up here."}
                      </p>
                    </div>
                  </div>
                  {showVisit && (
                    <button
                      type="button"
                      onClick={() => router.push(`/shop/${o.Seller.id}`)}
                      className="rounded-full bg-[#0A1A44] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0F2A6B] sm:px-5 sm:py-3 sm:text-sm"
                    >
                      Visit shop
                    </button>
                  )}
                </div>
                {o && (
                  <ol className="grid grid-cols-5 gap-1.5 text-[11px] font-semibold sm:text-sm">
                    {STEPS.map((step, i) => (
                      <li
                        key={step}
                        aria-current={step === o.status ? "step" : undefined}
                        className={`truncate border-t-8 pt-2 ${
                          i <= STEPS.indexOf(o.status) ? "border-black" : "border-white"
                        }`}
                      >
                        {STATUS[step].label}
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            );
          })}
        </div>

        <dl className="grid grid-cols-2 gap-2 rounded-3xl bg-white p-3 sm:grid-cols-4">
          {stats.map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse p-3">
              <dt className="text-xs">{label}</dt>
              <dd className="text-3xl font-extrabold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>

        <section className="rounded-3xl bg-white p-5">
          <h2 className="text-lg font-extrabold">Recent orders</h2>
          <div className="my-3 flex gap-2 overflow-x-auto pb-1">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                aria-pressed={activeTab === tab.key}
                className={`shrink-0 rounded-full px-3 py-2 text-xs font-semibold ${
                  activeTab === tab.key ? "bg-[#0A1A44] text-white" : "bg-[#f1f6fd]"
                }`}
              >
                {tab.label} {counts[tab.key]}
              </button>
            ))}
          </div>

          {!orders ? (
            listFailed ? (
              <div className="py-10 text-center text-sm">
                <p className="text-rose-700">Could not load these orders.</p>
                <button type="button" onClick={retry} className="mt-3 font-semibold underline">
                  Try again
                </button>
              </div>
            ) : (
              <div role="status" className="space-y-3 py-2">
                <span className="sr-only">Loading orders</span>
                <Block className="h-12" />
                <Block className="h-12" />
              </div>
            )
          ) : orders.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-600">No orders here yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {orders.map((o) => {
                const canOpenProduct = Boolean(o.productId);
                return (
                  <li
                    key={o.id}
                    onClick={() => canOpenProduct && router.push(`/product/${o.productId}`)}
                    className={`flex items-center gap-3 rounded-xl px-1 py-3 transition hover:bg-slate-50 ${
                      canOpenProduct ? "cursor-pointer" : ""
                    }`}
                  >
                    {o.productImage ? (
                      <img
                        src={o.productImage}
                        alt={o.name}
                        className="h-12 w-12 shrink-0 rounded-xl border border-slate-200 bg-slate-100 object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#0A1A44]">
                        <Package className="h-5 w-5" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">{o.name}</p>
                      {o.Seller?.id && !linkedShops.has(o.Seller.id) ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            router.push(`/shop/${o.Seller.id}`);
                          }}
                          className="block max-w-full truncate text-xs text-[#0F2A6B] underline"
                        >
                          {o.Seller.shopName}
                        </button>
                      ) : (
                        <p className="truncate text-xs text-slate-600">
                          {o.Seller?.shopName || "Awaiting seller"}
                        </p>
                      )}
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        #ORD-{o.id} • Qty: {o.quantity ?? 1}
                      </p>
                    </div>
                    <div className="shrink-0 space-y-1 text-right">
                      <p className="text-sm font-bold text-slate-900">{price(o)}</p>
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                          (STATUS[o.status] || STATUS.PENDING).pill
                        }`}
                      >
                        {(STATUS[o.status] || STATUS.PENDING).label}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}