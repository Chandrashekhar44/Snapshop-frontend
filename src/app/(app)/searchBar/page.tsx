"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle, ArrowLeft, BellRing, CheckCircle2, Clock, Loader2, MapPin, MessageCircle,
  Package, Radar, Search, Sparkles, Store, User, X,
} from "lucide-react";
import axios from "@/lib/axios";
import { formatDistance, formatPrice, sizedImage } from "@/types/shop";

type Product = {
  id: number;
  name: string;
  category: string;
  price: number;
  images: string[] | string;
  sellerId?: number;
  distance_meters?: number;
  relevance?: number;
};

type DemandInfo = {
  requestId: number;
  productName: string;
  category: string;
  radiusKm: number;
  message: string;
  sentAt: string;
};

type Sort = "relevance" | "distance" | "price-asc" | "price-desc";

const TRENDING = ["shoes", "headphones", "coffee", "jacket", "backpack", "watch"];

const CATEGORIES = [
  "ALL",
  "electronics",
  "fashion",
  "books",
  "sports",
  "grocery",
  "food",
  "beauty",
  "health",
  "home",
  "kitchen",
  "toys",
  "automotive",
  "mobile",
  "computers",
  "jewelry",
  "footwear",
  "stationery",
  "pet",
  "hardware",
  "gifts",
  "musical",
  "agriculture",
  "other",
];

const HOW_IT_WORKS = [
  { icon: Radar, title: "Searches within 5 km", desc: "First we check if any nearby shop already has this product listed." },
  { icon: BellRing, title: "Alerts nearby sellers", desc: "If it's not found, we automatically notify local sellers in that area." },
  { icon: MessageCircle, title: "Get notified on reply", desc: "When a seller responds or accepts, you'll receive an instant notification." },
];

const card = "rounded-3xl bg-white ring-1 ring-slate-200";
const primary = "rp-press inline-flex items-center justify-center gap-2 rounded-full bg-[#0A1A44] px-5 py-3 text-sm font-bold text-white hover:bg-black disabled:opacity-50";
const secondary = "rp-press inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold ring-1 ring-slate-200 hover:bg-blue-50";

const delay = (i: number) => ({ animationDelay: `${i * 80}ms` });

function getFirstImage(images: string[] | string | undefined): string {
  if (Array.isArray(images)) return images[0] || "";
  return typeof images === "string" ? images : "";
}

function highlight(text: string, query: string) {
  const q = query.trim();
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (!q || idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <span className="rounded bg-blue-100 px-0.5">{text.slice(idx, idx + q.length)}</span>
      {text.slice(idx + q.length)}
    </>
  );
}

export default function RequestProductPage() {
  const router = useRouter();

  const [query, setQuery] = useState("");
  const [lastQuery, setLastQuery] = useState("");
  const [category, setCategory] = useState("All Categories");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [sortBy, setSortBy] = useState<Sort>("relevance");
  const [history, setHistory] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [rawResults, setRawResults] = useState<Product[]>([]);
  const [demandInfo, setDemandInfo] = useState<DemandInfo | null>(null);
  const [recentRequests, setRecentRequests] = useState<DemandInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function performSearch(term: string, chosenCategory = category) {
    const trimmed = term.trim();
    if (!trimmed || loading) return;

    setShowSuggestions(false);
    setLoading(true);
    setError(null);
    setDemandInfo(null);
    setSelected(new Set());
    setLastQuery(trimmed);
    setQuery(trimmed);
    setHistory((prev) => [trimmed, ...prev.filter((t) => t !== trimmed)].slice(0, 6));

    try {
      const { data } = await axios.get("/api/products/request-order", {
        params: { query: trimmed, category: chosenCategory },
        withCredentials: true,
      });
      setHasSearched(true);

      if (data?.source === "seller-demand") {
        const info: DemandInfo = {
          requestId: Number(data.requestId) || 0,
          productName: data.productName || trimmed,
          category: data.category || chosenCategory,
          radiusKm: Number(data.radiusKm) || 5,
          message: data.message || "No matching product found locally. Nearby sellers have been notified.",
          sentAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        };
        setRawResults([]);
        setDemandInfo(info);
        setRecentRequests((prev) => [info, ...prev].slice(0, 5));
        return;
      }

      const list = Array.isArray(data) ? data : data?.results ?? data?.products;
      setRawResults(Array.isArray(list) ? list : []);
    } catch (err: any) {
      setError(err?.response?.data?.message || "We couldn't complete your request right now. Please try again.");
      setRawResults([]);
      setHasSearched(true);
    } finally {
      setLoading(false);
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    performSearch(query);
  };

  const toggleCategory = (cat: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(cat) ? next.delete(cat) : next.add(cat);
      return next;
    });

  const clearSearch = () => {
    setQuery("");
    setLastQuery("");
    setRawResults([]);
    setDemandInfo(null);
    setError(null);
    setHasSearched(false);
    setSelected(new Set());
  };

  const availableCategories = useMemo(
    () => Array.from(new Set(rawResults.map((p) => p.category))).sort(),
    [rawResults]
  );

  const results = useMemo(() => {
    const list = rawResults.filter((p) => !selected.size || selected.has(p.category));
    return list.sort((a, b) => {
      if (sortBy === "price-asc") return a.price - b.price;
      if (sortBy === "price-desc") return b.price - a.price;
      if (sortBy === "distance") return (a.distance_meters ?? Infinity) - (b.distance_meters ?? Infinity);
      return (b.relevance ?? 0) - (a.relevance ?? 0);
    });
  }, [rawResults, selected, sortBy]);

  const chips = (terms: string[], trending = false) => (
    <div className="flex flex-wrap justify-center gap-2">
      {terms.map((term, i) => (
        <button
          key={term}
          type="button"
          style={delay(i)}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => performSearch(term)}
          className="rp-rise rp-press inline-flex items-center gap-1 rounded-full bg-blue-50 px-4 py-2 text-xs font-semibold capitalize text-[#0A1A44] hover:bg-[#0A1A44] hover:text-white"
        >
          {trending && <Sparkles className="h-3 w-3" />}
          {term}
        </button>
      ))}
    </div>
  );

  return (
    <div className="rp min-h-screen overflow-x-hidden bg-[#f4f8ff] text-black">
      <style>{`
        @keyframes rp-rise { from { opacity: 0; transform: translateY(18px) scale(.98) } to { opacity: 1; transform: none } }
        @keyframes rp-ring { from { opacity: .7; transform: scale(.2) } to { opacity: 0; transform: scale(1) } }
        @keyframes rp-sweep { to { transform: rotate(360deg) } }
        @keyframes rp-float { 50% { transform: translateY(-6px) } }
        .rp-rise { animation: rp-rise .55s cubic-bezier(.22,1,.36,1) both }
        .rp-ring { animation: rp-ring 4s ease-out infinite both }
        .rp-sweep { animation: rp-sweep 6s linear infinite }
        .rp-float { animation: rp-float 3.5s ease-in-out infinite }
        .rp-press { transition: transform .2s, background-color .2s, color .2s }
        .rp-press:hover { transform: translateY(-2px) }
        .rp-press:active { transform: scale(.96) }
        @media (prefers-reduced-motion: reduce) { .rp * { animation: none !important; transition: none !important } }
      `}</style>

      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => router.push("/dashboard")} aria-label="Dashboard" className={`${secondary} !px-3 !py-2`}>
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Dashboard</span>
            </button>
            <span className="text-sm font-extrabold">Request Product</span>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => router.push("/shops")} aria-label="Nearby Shops" className={`${secondary} !px-3 !py-2`}>
              <Store className="h-4 w-4" />
              <span className="hidden sm:inline">Nearby Shops</span>
            </button>
            <button type="button" onClick={() => router.push("/inbox")} aria-label="Messages" className={`${secondary} !px-3 !py-2`}>
              <MessageCircle className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => router.push("/profileSettings")} aria-label="Profile settings" className={`${primary} !px-3 !py-2`}>
              <User className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero with animated radar */}
      <section className="relative px-4 pb-10 pt-12 text-center sm:pt-20">
        <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-24">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="rp-ring absolute inset-0 rounded-full border-2 border-blue-300" style={{ animationDelay: `${i}s` }} />
          ))}
          <span className="rp-sweep absolute inset-0 rounded-full" style={{ background: "conic-gradient(rgba(59,130,246,.18), transparent 70deg, transparent)" }} />
        </div>

        <div className="relative z-20 mx-auto max-w-3xl">
          <p className="rp-rise rp-float inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#0A1A44] ring-1 ring-blue-200">
            <BellRing className="h-3.5 w-3.5" /> Smart Request · Notifies nearby sellers if unavailable
          </p>
          <h1 className="rp-rise mt-5 text-4xl font-black tracking-tight text-[#0A1A44] sm:text-6xl" style={delay(1)}>
            Request what you need nearby
          </h1>
          <p className="rp-rise mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-700 sm:text-base" style={delay(2)}>
            We search local shops within <strong>5 km</strong> first. If no one has it listed yet, we
            automatically send a notification to nearby sellers — and alert you the moment someone responds.
          </p>

          <form onSubmit={handleSubmit} className="relative z-20 mt-8 flex flex-col gap-2 rounded-3xl bg-white p-2 shadow-2xl shadow-blue-900/15 ring-1 ring-blue-100 focus-within:ring-2 focus-within:ring-[#0A1A44] sm:flex-row sm:items-center sm:rounded-full">
            <div className="relative flex flex-1 items-center">
              <Search className="pointer-events-none absolute left-4 h-4 w-4 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                placeholder="What product are you looking for? (e.g. Nike Air Max, USB-C hub)"
                aria-label="Product to search or request"
                autoFocus
                className="h-12 w-full min-w-0 bg-transparent pl-11 pr-9 text-base outline-none sm:text-sm"
              />
              {query && (
                <button type="button" onClick={clearSearch} aria-label="Clear search" className="absolute right-2 p-1 text-slate-500">
                  <X className="h-4 w-4" />
                </button>
              )}
              {showSuggestions && !query.trim() && (
                <div className={`${card} rp-rise absolute inset-x-0 top-full z-30 mt-4 space-y-3 p-4 shadow-xl`}>
                  {history.length > 0 && (
                    <>
                      <p className="text-xs font-bold text-slate-500">Recent requests</p>
                      {chips(history)}
                    </>
                  )}
                  <p className="text-xs font-bold text-slate-500">Trending nearby</p>
                  {chips(TRENDING, true)}
                </div>
              )}
            </div>
            <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category" className="h-12 rounded-full bg-blue-50 px-4 text-sm font-semibold outline-none sm:w-48">
              {CATEGORIES.map((item) => <option key={item}>{item}</option>)}
            </select>
            <button type="submit" disabled={loading || !query.trim()} className={`${primary} h-12 shrink-0`}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              {loading ? "Checking..." : "Search & Request"}
            </button>
          </form>
        </div>

        <div className="relative mx-auto mt-10 grid max-w-4xl gap-3 text-left sm:grid-cols-3">
          {HOW_IT_WORKS.map(({ icon: Icon, title, desc }, i) => (
            <div key={title} style={delay(i + 3)} className="rp-rise">
              <div className={`${card} rp-press group h-full p-5`}>
                <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0A1A44] text-white transition-transform group-hover:rotate-12">
                  <Icon className="h-5 w-5" />
                </span>
                <p className="text-sm font-bold">{i + 1}. {title}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <main className="mx-auto max-w-6xl space-y-6 px-4 pb-12" aria-live="polite">
        {loading && (
          <div className={`${card} rp-rise flex flex-col items-center gap-3 p-10 text-center`}>
            <span className="relative flex h-24 w-24 items-center justify-center rounded-full bg-blue-50">
              <span className="absolute inset-0 animate-ping rounded-full bg-blue-200" />
              <Radar className="rp-sweep relative h-10 w-10 text-[#0A1A44]" />
            </span>
            <p className="font-bold">Searching nearby shops for &ldquo;{lastQuery}&rdquo;...</p>
            <p className="text-xs text-slate-600">
              Checking listings within 5 km. If unavailable, nearby sellers will be notified automatically.
            </p>
          </div>
        )}

        {!loading && error && (
          <div className={`${card} rp-rise flex flex-col items-center px-6 py-12 text-center`}>
            <AlertCircle className="h-10 w-10 text-rose-600" />
            <h2 className="mt-3 text-lg font-extrabold">Could not complete your request</h2>
            <p className="mt-1 max-w-md text-sm text-slate-600">{error}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button type="button" onClick={() => performSearch(lastQuery || query)} className={primary}>Try again</button>
              <button type="button" onClick={() => router.push("/shops")} className={secondary}>Browse nearby shops</button>
            </div>
          </div>
        )}

        {!loading && !error && demandInfo && (
          <div className={`${card} rp-rise overflow-hidden`}>
            <div className="bg-[#0A1A44] px-6 py-8 text-center text-white">
              <span className="relative mx-auto flex h-20 w-20 items-center justify-center">
                {[0, 1].map((i) => (
                  <span key={i} className="rp-ring absolute -inset-6 rounded-full border-2 border-blue-200" style={{ animationDelay: `${i * 2}s` }} />
                ))}
                <BellRing className="rp-float h-9 w-9" />
              </span>
              <h2 className="mt-4 text-xl font-black sm:text-2xl">Notifications sent to nearby sellers!</h2>
              <p className="mt-1 text-sm text-blue-100">{demandInfo.message}</p>
              <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#0A1A44]">
                <CheckCircle2 className="h-4 w-4" /> Live request active
                {demandInfo.requestId > 0 && <span>#REQ-{demandInfo.requestId}</span>}
              </p>
            </div>
            <div className="space-y-5 p-6">
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  ["Requested item", demandInfo.productName],
                  ["Category notified", demandInfo.category],
                  ["Search radius", `Within ${demandInfo.radiusKm} km`],
                ].map(([label, value], i) => (
                  <div key={label} style={delay(i + 2)} className="rp-rise rounded-2xl bg-blue-50 p-4">
                    <p className="text-xs text-slate-600">{label}</p>
                    <p className="mt-1 truncate text-sm font-extrabold">{value}</p>
                  </div>
                ))}
              </div>
              <div className="text-sm">
                <p className="font-bold">What happens next?</p>
                <p className="mt-1 text-slate-600">
                  Nearby sellers matching your request have been alerted. <strong>As soon as any seller responds</strong>,
                  you&apos;ll get a notification right in your notification bell on the dashboard and can chat with them in your inbox.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={() => router.push("/dashboard")} className={primary}>
                  <BellRing className="h-4 w-4" /> Go to Dashboard
                </button>
                <button type="button" onClick={() => router.push("/shops")} className={secondary}>
                  <Store className="h-4 w-4" /> Explore Nearby Shops
                </button>
                <button type="button" onClick={() => router.push(`/productSearch?search=${encodeURIComponent(demandInfo.productName)}`)} className={secondary}>
                  <Search className="h-4 w-4" /> Try regular search (all areas)
                </button>
              </div>
            </div>
          </div>
        )}

        {!loading && !error && !demandInfo && hasSearched && rawResults.length > 0 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold">
                  Found {results.length} matching {results.length === 1 ? "item" : "items"} within 5 km
                </h2>
                <p className="text-xs text-slate-600">
                  Available nearby for &ldquo;{lastQuery}&rdquo; — click any item to view details or visit the shop.
                </p>
              </div>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value as Sort)} aria-label="Sort results" className="rounded-full bg-white px-4 py-2 text-xs font-semibold ring-1 ring-slate-200">
                <option value="relevance">Most relevant</option>
                <option value="distance">Nearest first</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
              </select>
            </div>
            {availableCategories.length > 1 && (
              <div className="flex gap-2 overflow-x-auto py-1">
                {availableCategories.map((cat) => (
                  <button key={cat} type="button" aria-pressed={selected.has(cat)} onClick={() => toggleCategory(cat)} className={`rp-press shrink-0 rounded-full px-4 py-2 text-xs font-semibold ${selected.has(cat) ? "bg-[#0A1A44] text-white" : "bg-white ring-1 ring-slate-200"}`}>
                    {cat}
                  </button>
                ))}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {results.map((p, i) => {
                const imgUrl = getFirstImage(p.images);
                const distance = formatDistance(p.distance_meters);
                return (
                  <div key={p.id} className="rp-rise" style={delay(Math.min(i, 8))}>
                    <button type="button" onClick={() => router.push(`/product/${p.id}`)} className={`${card} rp-press group flex h-full w-full flex-col overflow-hidden text-left hover:shadow-xl`}>
                      <div className="relative aspect-square w-full overflow-hidden bg-blue-50">
                        {imgUrl ? (
                          <img src={sizedImage(imgUrl, 700)} alt={p.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-110" />
                        ) : (
                          <Package className="absolute inset-0 m-auto h-10 w-10 text-slate-300" />
                        )}
                        {distance && (
                          <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-white px-2 py-1 text-[11px] font-bold">
                            <MapPin className="h-3 w-3" /> {distance}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-1 flex-col p-3">
                        <p className="text-xs text-[#1E3A8A]">{p.category}</p>
                        <h3 className="mt-1 line-clamp-2 text-sm font-bold">{highlight(p.name, lastQuery)}</h3>
                        <p className="mt-auto pt-2 text-lg font-black">{formatPrice(p.price)}</p>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {!loading && !hasSearched && (
          <div className={`${card} p-6 text-center sm:p-10`}>
            <h2 className="text-lg font-extrabold">Popular local requests</h2>
            <p className="mx-auto mb-5 mt-1 max-w-md text-sm text-slate-600">
              Tap a quick suggestion or type anything above to check nearby shops — and automatically
              alert sellers if it isn&apos;t listed yet.
            </p>
            {chips(TRENDING, true)}
          </div>
        )}

        {recentRequests.length > 0 && !loading && (
          <div className={`${card} space-y-2 p-5`}>
            <h3 className="text-sm font-extrabold">Requests sent in this session</h3>
            <p className="text-xs text-slate-600">You&apos;ll be notified when a seller replies</p>
            {recentRequests.map((req, i) => (
              <div key={`${req.requestId}-${req.sentAt}-${i}`} style={delay(i)} className="rp-rise flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-blue-50 px-4 py-3 text-xs">
                <span className="font-bold">
                  {req.productName} <span className="font-normal text-slate-600">{req.category}</span>
                  {req.requestId > 0 && <span className="ml-2 text-[#1E3A8A]">#REQ-{req.requestId}</span>}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-600">
                  <Clock className="h-3 w-3" /> Sent at {req.sentAt}
                </span>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}