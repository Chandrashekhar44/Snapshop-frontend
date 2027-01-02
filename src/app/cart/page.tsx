"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Minus,
  Package,
  Plus,
  ShoppingBag,
  ShoppingCart,
  Store,
  Trash2,
} from "lucide-react";
import axios from "@/lib/axios";
import { useCartStore } from "@/store/cartStore";

type CartItem = {
  id: number;
  productId: number;
  quantity: number;
  Product: {
    id: number;
    name: string;
    price: number;
    category: string;
    images: string[];
    Seller: {
      id: number;
      shopName: string;
      shopAddress?: string;
    };
  };
};

type PlacedOrder = {
  id: number;
  productId: number;
  name: string;
  quantity: number;
  price: number;
  status: string;
  sellerId: number;
  shopName: string;
};

export default function CartPage() {
  const router = useRouter();
  const setCartCount = useCartStore((s) => s.setItemCount);

  const [items, setItems] = useState<CartItem[]>([]);
  const [subtotal, setSubtotal] = useState(0);
  const [itemCount, setItemCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [checkingOut, setCheckingOut] = useState(false);
  const [error, setError] = useState("");
  const [placedOrders, setPlacedOrders] = useState<PlacedOrder[]>([]);
  const [sellerCount, setSellerCount] = useState(0);

  const applyCart = (data: any) => {
    const list = data?.items ?? [];
    const count = data?.itemCount ?? 0;
    setItems(list);
    setSubtotal(data?.subtotal ?? 0);
    setItemCount(count);
    setCartCount(count);
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await axios.get("/api/products/cart", { withCredentials: true });
        if (active) applyCart(res.data?.data);
      } catch (err: any) {
        if (active) {
          setError(err?.response?.data?.message ?? "Could not load your cart.");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const updateQuantity = async (itemId: number, quantity: number) => {
    if (busyId !== null || checkingOut) return;
    setError("");
    try {
      setBusyId(itemId);
      const res = await axios.patch(
        `/api/products/cart/${itemId}`,
        { quantity },
        { withCredentials: true }
      );
      applyCart(res.data?.data);
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Could not update item quantity.");
    } finally {
      setBusyId(null);
    }
  };

  const removeItem = async (itemId: number) => {
    if (busyId !== null || checkingOut) return;
    setError("");
    try {
      setBusyId(itemId);
      const res = await axios.delete(`/api/products/cart/${itemId}`, {
        withCredentials: true,
      });
      applyCart(res.data?.data);
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Could not remove item.");
    } finally {
      setBusyId(null);
    }
  };

  const clearAll = async () => {
    if (checkingOut || items.length === 0) return;
    setError("");
    try {
      setCheckingOut(true);
      const res = await axios.delete("/api/products/cart", { withCredentials: true });
      applyCart(res.data?.data);
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Could not clear cart.");
    } finally {
      setCheckingOut(false);
    }
  };

  const handleCheckout = async () => {
    if (checkingOut || items.length === 0) return;
    setError("");
    try {
      setCheckingOut(true);
      const res = await axios.post(
        "/api/products/cart/checkout",
        {},
        { withCredentials: true }
      );
      const orders = res.data?.data?.orders ?? [];
      setPlacedOrders(orders);
      setSellerCount(res.data?.data?.sellerCount ?? 1);
      applyCart({ items: [], itemCount: 0, subtotal: 0 });
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Checkout failed. Please try again.");
    } finally {
      setCheckingOut(false);
    }
  };

  const uniqueSellers = new Set(items.map((i) => i.Product?.Seller?.id).filter(Boolean)).size;

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-100"
          >
            <ArrowLeft className="h-4 w-4" />
            Dashboard
          </button>

          <button
            type="button"
            onClick={() => router.push("/sellOrBuy")}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#0F2A6B] shadow-sm transition hover:bg-blue-50"
          >
            <ShoppingBag className="h-4 w-4" />
            Browse products
          </button>
        </div>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#0A1A44] sm:text-3xl">
              Your Cart
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {itemCount > 0
                ? `${itemCount} item${itemCount === 1 ? "" : "s"} across ${uniqueSellers} seller${uniqueSellers === 1 ? "" : "s"}`
                : "Add products from any shop and place all orders at once"}
            </p>
          </div>

          {items.length > 0 && (
            <button
              type="button"
              onClick={clearAll}
              disabled={checkingOut}
              className="text-xs font-semibold text-red-600 hover:underline disabled:opacity-50"
            >
              Clear cart
            </button>
          )}
        </div>

        {error && (
          <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        {placedOrders.length > 0 ? (
          <div className="rounded-3xl border border-emerald-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {placedOrders.length} order{placedOrders.length === 1 ? "" : "s"} placed!
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Sent to {sellerCount} seller{sellerCount === 1 ? "" : "s"} for confirmation.
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              {placedOrders.map((o) => (
                <div
                  key={o.id}
                  onClick={() => o.productId && router.push(`/product/${o.productId}`)}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 transition hover:border-[#0F2A6B]/40 hover:bg-blue-50/40"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">{o.name}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      #ORD-{o.id} • {o.shopName} • Qty: {o.quantity}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-extrabold text-[#0A1A44]">
                    ₹{Number(o.price).toLocaleString("en-IN")}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => router.push("/dashboard")}
                className="rounded-xl bg-gradient-to-r from-[#0F2A6B] to-[#0A1A44] px-5 py-3 text-sm font-bold text-white shadow-md transition hover:brightness-110"
              >
                Track orders in Dashboard
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlacedOrders([]);
                  router.push("/sellOrBuy");
                }}
                className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Continue shopping
              </button>
            </div>
          </div>
        ) : loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-3xl bg-white p-4 shadow-sm" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-[#0F2A6B]">
              <ShoppingCart className="h-8 w-8" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">Your cart is empty</h2>
            <p className="mt-1 text-sm text-slate-500">
              Browse products and add items from one or multiple sellers to checkout together.
            </p>
            <button
              type="button"
              onClick={() => router.push("/sellOrBuy")}
              className="mt-6 rounded-xl bg-gradient-to-r from-[#0F2A6B] to-[#0A1A44] px-6 py-3 text-sm font-bold text-white shadow-md transition hover:brightness-110"
            >
              Browse products
            </button>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
            <div className="space-y-4">
              {items.map((item) => {
                const p = item.Product;
                const img = p?.images?.[0];
                const isBusy = busyId === item.id;
                return (
                  <div
                    key={item.id}
                    className={`flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm transition sm:flex-row sm:items-center ${
                      isBusy ? "opacity-60" : ""
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => router.push(`/product/${p.id}`)}
                      className="flex h-24 w-full shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-slate-100 sm:w-24"
                    >
                      {img ? (
                        <img
                          src={img}
                          alt={p.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Package className="h-7 w-7 text-slate-400" />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => router.push(`/product/${p.id}`)}
                        className="block truncate text-left text-base font-bold text-slate-900 hover:text-[#0F2A6B] hover:underline"
                      >
                        {p.name}
                      </button>
                      {p.Seller && (
                        <button
                          type="button"
                          onClick={() => router.push(`/shop/${p.Seller.id}`)}
                          className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#0F2A6B] hover:underline"
                        >
                          <Store className="h-3 w-3" />
                          {p.Seller.shopName}
                        </button>
                      )}
                      <p className="mt-1.5 text-sm font-extrabold text-[#0A1A44]">
                        ₹{(Number(p.price) * item.quantity).toLocaleString("en-IN")}
                        <span className="ml-1.5 text-xs font-normal text-slate-400">
                          (₹{Number(p.price).toLocaleString("en-IN")} each)
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          disabled={isBusy}
                          aria-label="Decrease quantity"
                          className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-700 shadow-sm transition hover:bg-slate-100 disabled:opacity-40"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-7 text-center text-sm font-bold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          disabled={isBusy || item.quantity >= 20}
                          aria-label="Increase quantity"
                          className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-700 shadow-sm transition hover:bg-slate-100 disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        disabled={isBusy}
                        aria-label="Remove item"
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="h-fit rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">Order summary</h2>
              <div className="mt-4 space-y-2.5 border-b border-slate-100 pb-4 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Items ({itemCount})</span>
                  <span className="font-semibold text-slate-900">
                    ₹{Number(subtotal).toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Sellers</span>
                  <span className="font-semibold text-slate-900">{uniqueSellers}</span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <span className="text-base font-bold text-slate-900">Total</span>
                <span className="text-2xl font-black text-[#0A1A44]">
                  ₹{Number(subtotal).toLocaleString("en-IN")}
                </span>
              </div>

              <button
                type="button"
                onClick={handleCheckout}
                disabled={checkingOut}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#0F2A6B] to-[#0A1A44] py-4 text-sm font-bold text-white shadow-lg shadow-blue-950/25 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
              >
                {checkingOut ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Processing orders…
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-5 w-5" />
                    Place all orders
                  </>
                )}
              </button>
              <p className="mt-3 text-center text-xs text-slate-400">
                Separate orders are sent to each seller automatically.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
