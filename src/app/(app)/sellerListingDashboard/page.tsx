"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  Eye,
  Package,
  ImageOff,
  Trash2,
  CheckCircle2,
  X,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import axios from "../../../lib/axios";
import { useRouter } from "next/navigation";


const API = {
  list: "/api/products/seedListings",
  remove: (id: number | string) => `/api/products/product/${id}`, 
};
const ROUTES = {
  create: "/sellOrBuy",
};

type Listing = {
  id: number | string;
  name: string;
  price: number;
  category: string;
  createdAt: string;

  image?: string;
  imageUrl?: string;
  images?: string[];

  stock?: number;
  views?: number;
  status?: string;
};

type Toast = { kind: "success" | "error"; text: string } | null;

const getStatus = (l: Listing) =>
  l.status || (l.stock === 0 ? "Sold out" : "Active");

const getListingImage = (l: Listing) => {
  if (l.image) return l.image;
  if (l.imageUrl) return l.imageUrl;
  if (Array.isArray(l.images) && l.images.length > 0) return l.images[0];
  return undefined;
};

const formatDate = (date: string) => {
  if (!date) return "";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
};

const formatPrice = (price: number) =>
  `₹${Number(price || 0).toLocaleString("en-IN")}`;



function ProductImage({ src, alt }: { src?: string; alt: string }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400">
        <ImageOff className="size-7" strokeWidth={1.5} />
        <span className="text-xs font-medium">No image</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
    />
  );
}

function SkeletonCard() {
  return (
    <div className="animate-pulse overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="aspect-[4/3] bg-slate-100" />
      <div className="space-y-3 p-4">
        <div className="h-3 w-16 rounded bg-slate-100" />
        <div className="h-4 w-3/4 rounded bg-slate-100" />
        <div className="h-6 w-24 rounded bg-slate-100" />
        <div className="h-10 w-full rounded-xl bg-slate-100" />
      </div>
    </div>
  );
}


export default function SellerListingsDashboard() {
  const router = useRouter();

  const [items, setItems] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<Listing | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<Toast>(null);

  const showToast = (kind: "success" | "error", text: string) =>
    setToast({ kind, text });

  const fetchListings = useCallback(async () => {
    try {
      setLoading(true);
      setError(false);
      const res = await axios.get(API.list);
      const data = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.products)
        ? res.data.products
        : [];
      setItems(data);
    } catch (err) {
      console.error("Failed to fetch listings:", err);
      setItems([]);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !deleting) setDeleteTarget(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [deleting]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    try {
      setDeleting(true);
      await axios.delete(API.remove(target.id));
      setItems((prev) => prev.filter((x) => x.id !== target.id));
      setDeleteTarget(null);
      showToast("success", "Listing deleted");
    } catch (err) {
      console.error("Delete failed:", err);
      showToast("error", "Couldn't delete that listing. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  const listings = useMemo(() => {
    const search = query.toLowerCase().trim();
    if (!search) return items;
    return items.filter(
      (l) =>
        l.name?.toLowerCase().includes(search) ||
        l.category?.toLowerCase().includes(search)
    );
  }, [items, query]);

  return (
    <div className="min-h-screen w-full bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-10 lg:px-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              My listings
            </h1>
            <p className="mt-1.5 text-sm text-slate-500 sm:text-base">
              {loading
                ? "Loading your products…"
                : `${items.length} ${items.length === 1 ? "product" : "products"} listed`}
            </p>
          </div>
          <button
            onClick={() => router.push(ROUTES.create)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-700/25 transition hover:bg-blue-800 active:scale-[0.98] focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-700/30"
          >
            <Plus className="size-4" strokeWidth={2.2} />
            New listing
          </button>
        </header>

        {items.length > 0 && (
          <div className="relative mt-6 max-w-md">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
              strokeWidth={2}
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search your listings"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-blue-700 focus:ring-4 focus:ring-blue-700/10"
            />
          </div>
        )}

        <div className="mt-6">
          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                <AlertTriangle className="size-6" strokeWidth={1.8} />
              </div>
              <p className="text-lg font-semibold text-slate-900">We couldn't load your listings</p>
              <p className="mt-1 text-sm text-slate-500">Check your connection and try again.</p>
              <button
                onClick={fetchListings}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
              >
                <RefreshCw className="size-4" /> Try again
              </button>
            </div>
          ) : listings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <ImageOff className="size-6" strokeWidth={1.6} />
              </div>
              <p className="text-lg font-semibold text-slate-900">
                {query ? "No listings match your search" : "No listings yet"}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                {query
                  ? "Try a different name or category."
                  : "Create your first listing to start selling."}
              </p>
              {!query && (
                <button
                  onClick={() => router.push(ROUTES.create)}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
                >
                  <Plus className="size-4" /> New listing
                </button>
              )}
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {listings.map((l) => {
                const stock = typeof l.stock === "number" ? l.stock : undefined;

                return (
                  <article
                    key={l.id}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/10"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                      <ProductImage src={getListingImage(l)} alt={l.name} />
                      <span className="absolute left-3 top-3">
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col gap-3 p-4">
                      <div>
                        {l.category && (
                          <span className="inline-block rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-800">
                            {l.category}
                          </span>
                        )}
                        <h3 className="mt-2 line-clamp-2 text-base font-semibold leading-snug text-slate-900">
                          {l.name}
                        </h3>
                      </div>

                      <p className="text-2xl font-bold tracking-tight text-slate-900">
                        {formatPrice(l.price)}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        {stock !== undefined && (
                          <span className="inline-flex items-center gap-1.5">
                            <Package className="size-3.5" strokeWidth={1.8} />
                            {stock === 0 ? "Out of stock" : `${stock} in stock`}
                          </span>
                        )}
                        
                        {l.createdAt && formatDate(l.createdAt) && (
                          <span>Listed {formatDate(l.createdAt)}</span>
                        )}
                      </div>

                      <button
                        onClick={() => setDeleteTarget(l)}
                        className="mt-auto inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-500/20"
                      >
                        <Trash2 className="size-4" strokeWidth={1.9} />
                        Delete
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          onClick={() => !deleting && setDeleteTarget(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-title"
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <Trash2 className="size-5" strokeWidth={1.9} />
              </div>
              <div className="min-w-0">
                <h2 id="delete-title" className="text-lg font-bold text-slate-900">
                  Delete this listing?
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  <span className="font-semibold text-slate-800">{deleteTarget.name}</span> will be
                  removed permanently. To change anything, delete it and create a new listing.
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="h-11 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={deleting}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-red-600 px-5 text-sm font-semibold text-white shadow-lg shadow-red-600/25 transition hover:bg-red-700 disabled:opacity-70"
              >
                {deleting ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    Deleting…
                  </>
                ) : (
                  "Delete listing"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex justify-center px-4">
          <div
            role="status"
            className={
              "pointer-events-auto flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-xl " +
              (toast.kind === "success" ? "bg-slate-900" : "bg-red-600")
            }
          >
            {toast.kind === "success" ? (
              <CheckCircle2 className="size-4 text-green-400" />
            ) : (
              <AlertTriangle className="size-4" />
            )}
            {toast.text}
            <button
              onClick={() => setToast(null)}
              aria-label="Dismiss"
              className="ml-1 rounded p-0.5 text-white/70 hover:text-white"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}