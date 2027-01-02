"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Store,
  Truck,
} from "lucide-react";
import axios from "../../../lib/axios";
import { useAuthStore } from "@/store/authStore";
import { useMessageStore } from "@/store/messageStore";
import { useCartStore } from "@/store/cartStore";

type Product = {
  id: number;
  name: string;
  price: number;
  category: string;
  condition?: string | null;
  description?: string | null;
  images: string[];
  Seller: {
    id: number;
    userId: number;
    shopName: string;
    shopAddress?: string;
    shopCategory?: string;
  };
};

type PlacedOrder = {
  id: number;
  name: string;
  quantity: number;
  price: number;
  status: string;
  shopName?: string;
};

const sized = (url: string) =>
  url.includes("res.cloudinary.com")
    ? url.replace("/upload/", "/upload/f_auto,q_auto,c_limit,w_1400/")
    : url;

export default function ProductView() {
  const id = Number(useParams().id);
  const router = useRouter();
  const authUser = useAuthStore((s) => s.user);
  const setAuthUser = useAuthStore((s) => s.setUser);
  const { setActiveConversationId } = useMessageStore();
  const cartCount = useCartStore((s) => s.itemCount);
  const setCartCount = useCartStore((s) => s.setItemCount);
  const fetchCartCount = useCartStore((s) => s.fetchCartCount);

  const [product, setProduct] = useState<Product | null>(null);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [orderState, setOrderState] = useState<"idle" | "placing" | "placed" | "failed">("idle");
  const [orderError, setOrderError] = useState("");
  const [placedOrder, setPlacedOrder] = useState<PlacedOrder | null>(null);
  const [chatLoading, setChatLoading] = useState(false);
  const [cartState, setCartState] = useState<"idle" | "adding" | "added">("idle");

  useEffect(() => {
    fetchCartCount();
  }, [fetchCartCount]);

  useEffect(() => {
    if (!id) return;
    let current = true;
    setProduct(null);
    setFailed(false);
    setActive(0);
    setQuantity(1);
    setOrderState("idle");
    setOrderError("");
    setPlacedOrder(null);

    axios
      .get(`/api/products/product/${id}`, { withCredentials: true })
      .then((res) => current && setProduct(res.data.data))
      .catch(() => current && setFailed(true));

    return () => {
      current = false;
    };
  }, [id]);

  if (failed) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 px-4 text-slate-900">
        <p className="text-base font-semibold">This product couldn&apos;t be loaded.</p>
        <button
          onClick={() => router.back()}
          className="rounded-xl bg-gradient-to-r from-[#0F2A6B] to-[#0A1A44] px-6 py-3 text-sm font-semibold text-white"
        >
          Go back
        </button>
      </div>
    );
  }

  if (!product) {
    return (
      <div role="status" aria-label="Loading product" className="min-h-screen animate-pulse bg-slate-50 p-4 sm:p-8">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1.3fr_1fr]">
          <div className="aspect-square rounded-3xl bg-slate-200/70" />
          <div className="space-y-4">
            <div className="h-8 w-3/4 rounded-full bg-slate-200/70" />
            <div className="h-8 w-1/3 rounded-full bg-slate-200/70" />
            <div className="h-56 rounded-3xl bg-slate-200/70" />
          </div>
        </div>
      </div>
    );
  }

  const images = product.images ?? [];
  const move = (step: number) => setActive((i) => (i + step + images.length) % images.length);
  const totalPrice = Number(product.price) * quantity;

  const placeOrder = async () => {
    setOrderState("placing");
    setOrderError("");
    try {
      const res = await axios.post(
        "/api/products/place-order",
        { productId: product.id, quantity },
        { withCredentials: true }
      );
      setPlacedOrder(res.data?.order ?? null);
      setOrderState("placed");
    } catch (err: any) {
      setOrderError(
        err?.response?.data?.message ?? "Order didn't go through. Please try again."
      );
      setOrderState("failed");
    }
  };

  const handleAddToCart = async () => {
    if (cartState === "adding") return;
    setOrderError("");
    try {
      setCartState("adding");
      const res = await axios.post(
        "/api/products/cart",
        { productId: product.id, quantity },
        { withCredentials: true }
      );
      const count = res.data?.data?.itemCount;
      if (typeof count === "number") {
        setCartCount(count);
      } else {
        fetchCartCount();
      }
      setCartState("added");
      setTimeout(() => setCartState("idle"), 2000);
    } catch (err: any) {
      setCartState("idle");
      setOrderError(err?.response?.data?.message ?? "Could not add item to cart.");
      setOrderState("failed");
    }
  };

  const handleChatWithSeller = async () => {
    if (!product.Seller?.userId || chatLoading) return;
    try {
      setChatLoading(true);
      let buyerUserId = authUser?.id;
      if (!buyerUserId) {
        const me = await axios.get("/api/auth/me", { withCredentials: true });
        if (me.data?.data) {
          setAuthUser(me.data.data);
          buyerUserId = me.data.data.id;
        }
      }
      if (!buyerUserId) {
        router.push("/sign-in");
        return;
      }

      const sellerUserId = product.Seller.userId;
      let convId: number | null = null;

      try {
        const found = await axios.get("/api/messages/conversations/find", {
          params: { buyerId: buyerUserId, sellerId: sellerUserId },
          withCredentials: true,
        });
        convId = found.data?.id ?? found.data?.conversation?.id ?? null;
      } catch {
        // Not found yet — create below
      }

      if (!convId) {
        const created = await axios.post(
          "/api/messages/conversations",
          { buyerId: buyerUserId, sellerId: sellerUserId },
          { withCredentials: true }
        );
        convId = created.data?.id ?? created.data?.conversation?.id ?? null;
      }

      if (convId) {
        setActiveConversationId(Number(convId));
        router.push(`/inbox?conversationId=${convId}`);
      } else {
        router.push("/inbox");
      }
    } catch (err) {
      console.error("Failed to open chat with seller:", err);
      router.push("/inbox");
    } finally {
      setChatLoading(false);
    }
  };

  const arrow =
    "absolute top-1/2 -translate-y-1/2 rounded-full bg-white/95 p-2.5 text-slate-800 shadow-md transition hover:scale-105";

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex items-center justify-between">
          <button
            onClick={() => router.back()}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-100"
          >
            <ChevronLeft className="h-4 w-4" /> Back
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => router.push("/cart")}
              className="relative inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-100"
            >
              <ShoppingCart className="h-4 w-4 text-[#0F2A6B]" />
              Cart
              {cartCount > 0 && (
                <span className="rounded-full bg-[#0F2A6B] px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {cartCount}
                </span>
              )}
            </button>
            <button
              onClick={() => router.push("/dashboard")}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#0F2A6B] shadow-sm transition hover:bg-blue-50"
            >
              <ShoppingBag className="h-4 w-4" />
              My Orders
            </button>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          {/* Gallery */}
          <div className="flex min-w-0 flex-col-reverse gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:self-start">
            {images.length > 1 && (
              <div className="flex shrink-0 gap-2.5 overflow-x-auto sm:max-h-[540px] sm:flex-col sm:overflow-y-auto">
                {images.map((img, i) => (
                  <button
                    key={img}
                    onClick={() => setActive(i)}
                    aria-label={`Show photo ${i + 1}`}
                    className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                      active === i ? "border-[#0F2A6B]" : "border-slate-100 opacity-75 hover:opacity-100"
                    }`}
                  >
                    <img src={sized(img)} alt="" loading="lazy" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
            <div className="relative aspect-[4/5] w-full min-w-0 overflow-hidden rounded-2xl bg-slate-50 sm:aspect-square sm:flex-1">
              {images[active] && (
                <img
                  src={sized(images[active])}
                  alt={product.name}
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-contain p-2"
                />
              )}
              {images.length > 1 && (
                <>
                  <button onClick={() => move(-1)} aria-label="Previous photo" className={`${arrow} left-3`}>
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button onClick={() => move(1)} aria-label="Next photo" className={`${arrow} right-3`}>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Purchase & Details Panel */}
          <div className="min-w-0 space-y-5">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#0F2A6B]">
                  {product.category}
                </span>
                {product.condition && (
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                    {product.condition}
                  </span>
                )}
              </div>

              <h1 className="mt-3 break-words text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                {product.name}
              </h1>

              <div className="mt-4 flex items-baseline gap-3">
                <p className="text-3xl font-black text-[#0A1A44]">
                  ₹{Number(product.price).toLocaleString("en-IN")}
                </p>
                <span className="text-xs font-medium text-slate-500">per unit</span>
              </div>

              {/* Quantity selector */}
              {orderState !== "placed" && (
                <div className="mt-5 flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Quantity
                    </p>
                    <p className="text-sm font-bold text-slate-900">
                      Total: ₹{totalPrice.toLocaleString("en-IN")}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1 || orderState === "placing"}
                      aria-label="Decrease quantity"
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 disabled:opacity-40"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-8 text-center text-sm font-bold tabular-nums text-slate-900">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                      disabled={quantity >= 20 || orderState === "placing"}
                      aria-label="Increase quantity"
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}

              {orderState === "placed" && placedOrder ? (
                <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-emerald-900">
                        Order placed! (#ORD-{placedOrder.id})
                      </p>
                      <p className="mt-1 text-xs text-emerald-800">
                        {placedOrder.quantity} × {placedOrder.name} • ₹
                        {Number(placedOrder.price).toLocaleString("en-IN")}
                      </p>
                      <p className="mt-1 text-xs text-emerald-700">
                        Sent to {placedOrder.shopName ?? product.Seller?.shopName} for confirmation.
                      </p>
                      <button
                        type="button"
                        onClick={() => router.push("/dashboard")}
                        className="mt-3 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
                      >
                        Track in Dashboard
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-5 space-y-3">
                  <button
                    onClick={placeOrder}
                    disabled={orderState === "placing"}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#0F2A6B] to-[#0A1A44] py-4 text-sm font-bold text-white shadow-lg shadow-blue-950/25 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
                  >
                    {orderState === "placing" ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        Placing order…
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="h-5 w-5" />
                        Buy now • ₹{totalPrice.toLocaleString("en-IN")}
                      </>
                    )}
                  </button>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={handleAddToCart}
                      disabled={cartState === "adding"}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#0F2A6B] bg-blue-50/70 py-3.5 text-sm font-bold text-[#0F2A6B] transition hover:bg-blue-100 disabled:opacity-60"
                    >
                      {cartState === "adding" ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : cartState === "added" ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <ShoppingCart className="h-4 w-4" />
                      )}
                      {cartState === "added" ? "Added to cart" : "Add to cart"}
                    </button>

                    <button
                      type="button"
                      onClick={handleChatWithSeller}
                      disabled={chatLoading}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white py-3.5 text-sm font-bold text-slate-800 transition hover:border-[#0F2A6B] hover:bg-blue-50/50 disabled:opacity-60"
                    >
                      {chatLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <MessageCircle className="h-4 w-4" />
                      )}
                      Chat with seller
                    </button>
                  </div>
                </div>
              )}

              {orderState === "failed" && orderError && (
                <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {orderError}
                </p>
              )}

              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <Truck className="h-4 w-4 text-[#0F2A6B]" />
                  <span>Fast local fulfillment</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#0F2A6B]" />
                  <span>Direct seller chat</span>
                </div>
              </div>
            </div>

            {product.Seller && (
              <button
                onClick={() => router.push(`/shop/${product.Seller.id}`)}
                className="flex w-full items-center gap-4 rounded-3xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-[#0F2A6B]/40 hover:shadow-md"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1E3A8A] to-[#0A1A44] text-lg font-bold text-white shadow">
                  {product.Seller.shopName.charAt(0).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 font-bold text-slate-900">
                    <Store className="h-3.5 w-3.5 text-[#0F2A6B]" />
                    {product.Seller.shopName}
                  </span>
                  {product.Seller.shopAddress && (
                    <span className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-500">
                      <MapPin className="h-3 w-3 shrink-0" />
                      {product.Seller.shopAddress}
                    </span>
                  )}
                </span>
                <ChevronRight className="h-5 w-5 text-slate-400" />
              </button>
            )}

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-slate-500">
                Product description
              </h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {product.description?.trim()
                  ? product.description
                  : "No description provided by the seller."}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
