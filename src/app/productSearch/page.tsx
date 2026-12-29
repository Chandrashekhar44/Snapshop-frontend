"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Mic, Search, Store, X } from "lucide-react";
import axios from "../../lib/axios";

export type Product = {
  id: string;
  name: string;
  category: string;
  description?: string | null;
  price: number;
  images: string[];
  Seller?: { id: number; shopName: string; shopAddress?: string };
};

type Variant = "grid" | "rail" | "tall" | "wide" | "hero" | "row";

// Add a new shape here, then handle it in Mixed.
const LAYOUTS = ["rail", "hero", "row", "tall", "wide"] as const;

const hash = (text: string) =>
  [...text].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
type Status = "loading" | "idle" | "more" | "failed" | "moreFailed";
type Feed = { key: string; pages: Product[][]; total: number; page: number; hasNext: boolean };

const emptyFeed: Feed = { key: "", pages: [], total: 0, page: 0, hasNext: false };
const RECENT = "recent-searches";

const sized = (url: string) =>
  url.includes("res.cloudinary.com")
    ? url.replace("/upload/", "/upload/f_auto,q_auto,c_limit,w_800/")
    : url;

const money = (n: number) => `₹${Number(n).toLocaleString("en-IN")}`;

const grid =
  "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6";

function Card({ p, variant = "grid" }: { p: Product; variant?: Variant }) {
  const router = useRouter();
  const row = variant === "row";
  const hero = variant === "hero";

  return (
    <button
      type="button"
      onClick={() => router.push(`/product/${p.id}`)}
      className={`group min-w-0 overflow-hidden rounded-2xl bg-white text-left ring-1 ring-slate-200 transition hover:ring-[#0F2A6B]/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0F2A6B] ${
        row ? "flex items-center gap-3 p-2" : "flex flex-col"
      } ${variant === "rail" ? "w-40 shrink-0 snap-start sm:w-52" : variant === "tall" ? "w-36 shrink-0 snap-start sm:w-48" : ""} ${
        hero ? "col-span-2 row-span-2" : ""
      }`}
    >
      <div
        className={`overflow-hidden bg-slate-100 ${
          row ? "h-20 w-20 shrink-0 rounded-xl" : hero ? "min-h-48 w-full flex-1" : variant === "tall" ? "aspect-[9/16] w-full" : variant === "wide" ? "aspect-video w-full" : "aspect-square w-full"
        } relative`}
      >
        {p.images?.[0] && (
          <img
            src={sized(p.images[0])}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105 motion-reduce:transition-none"
          />
        )}
      </div>

      <div className={`min-w-0 ${row ? "flex-1" : "w-full p-3"}`}>
        <h3 className={`truncate font-bold ${hero ? "text-lg" : "text-sm"}`}>{p.name}</h3>
        {p.Seller?.shopName && (
          <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
            <Store className="h-3 w-3 shrink-0" />
            <span className="truncate">{p.Seller.shopName}</span>
          </p>
        )}
        <p className="mt-1 font-extrabold text-[#0A1A44]">{money(p.price)}</p>
      </div>
    </button>
  );
}

// Each fetched page is grouped by category, so loading more never reshuffles what is on screen.
function Mixed({ items, seed, start }: { items: Product[]; seed: number; start: number }) {
  const groups = new Map<string, Product[]>();
  items.forEach((p) => groups.set(p.category, [...(groups.get(p.category) ?? []), p]));

  // The seed changes on each visit, so the category order does too, but stays fixed while scrolling.
  const big = [...groups]
    .filter(([, list]) => list.length >= 3)
    .sort(([a], [b]) => hash(a + seed) - hash(b + seed));
  const rest = [...groups].filter(([, list]) => list.length < 3).flatMap(([, list]) => list);

  return (
    <>
      {big.map(([name, list], i) => {
        const layout = LAYOUTS[(start + i) % LAYOUTS.length];
        return (
          <section key={name}>
            <h2 className="mb-3 text-lg font-extrabold sm:text-xl">{name}</h2>
            {layout === "rail" || layout === "tall" ? (
              <div className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 py-1 sm:-mx-8 sm:scroll-px-8 sm:px-8">
                {list.map((p) => <Card key={p.id} p={p} variant={layout} />)}
              </div>
            ) : layout === "wide" ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((p) => <Card key={p.id} p={p} variant="wide" />)}
              </div>
            ) : layout === "hero" ? (
              <div className={`${grid} grid-flow-row-dense`}>
                {list.map((p, n) => <Card key={p.id} p={p} variant={n === 0 ? "hero" : "grid"} />)}
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {list.map((p) => <Card key={p.id} p={p} variant="row" />)}
              </div>
            )}
          </section>
        );
      })}
      {rest.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-extrabold sm:text-xl">More to explore</h2>
          <div className={grid}>{rest.map((p) => <Card key={p.id} p={p} />)}</div>
        </section>
      )}
    </>
  );
}

function Skeleton() {
  return (
    <div className={grid} role="status" aria-label="Loading products">
      {Array.from({ length: 10 }, (_, i) => (
        <div key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-slate-200" />
      ))}
    </div>
  );
}

function Results() {
  const router = useRouter();
  const [seed] = useState(() => Math.random());
  const search = useSearchParams().get("search") || "";

  const [query, setQuery] = useState(search);
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("none");
  const [price, setPrice] = useState<number | null>(null); // slider position
  const [maxPrice, setMaxPrice] = useState<number | null>(null); // applied after a pause
  const [categories, setCategories] = useState<string[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [ceiling, setCeiling] = useState(0);
  const [feed, setFeed] = useState(emptyFeed);
  const [status, setStatus] = useState<Status>("loading");
  const [retry, setRetry] = useState(0);
  const [recent, setRecent] = useState<string[]>([]);
  const [canSpeak, setCanSpeak] = useState(false);
  const [voice, setVoice] = useState<{ text: string; error: string; hearing: boolean } | null>(null);
  const voiceRef = useRef<any>(null);
  const bars = useRef<HTMLDivElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const activeKey = useRef("");

  const key = JSON.stringify([search, category, maxPrice, sort]);

  const request = useCallback(
    (page: number) =>
      axios.get("/api/products/buy/product-search", {
        params: {
          query: search,
          page,
          limit: 20,
          ...(category !== "All" && { category }),
          ...(maxPrice !== null && { maxPrice }),
          ...(sort !== "none" && { sort: sort === "low" ? "price-low" : "price-high" }),
        },
        withCredentials: true,
      }),
    [search, category, maxPrice, sort]
  );

  useEffect(() => {
    setQuery((q) => (q.trim() === search ? q : search));
    setCategory("All");
    setSort("none");
    setPrice(null);
    setMaxPrice(null);
  }, [search]);

  // Search as you type.
  useEffect(() => {
    const next = query.trim();
    if (next === search) return;
    const t = setTimeout(
      () => router.replace(`?search=${encodeURIComponent(next)}`, { scroll: false }),
      450
    );
    return () => clearTimeout(t);
  }, [query]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const t = setTimeout(() => setMaxPrice(price), 350);
    return () => clearTimeout(t);
  }, [price]);

  useEffect(() => {
    try {
      setRecent(JSON.parse(localStorage.getItem(RECENT) || "[]"));
    } catch {}
    setCanSpeak("SpeechRecognition" in window || "webkitSpeechRecognition" in window);
  }, []);

  // First page. An empty search asks the backend for every product.
  useEffect(() => {
    activeKey.current = key;
    let active = true;
    setStatus("loading");

    request(1)
      .then(({ data }) => {
        if (!active) return;
        setFeed({
          key,
          pages: [data.data ?? []],
          total: data.pagination?.totalProducts ?? 0,
          page: 1,
          hasNext: Boolean(data.pagination?.hasNextPage),
        });
        setCategories(data.categories ?? []);
        setCounts(data.categoryCounts ?? {});
        if (maxPrice === null) setCeiling(Number(data.maxAvailablePrice ?? 0));
        setStatus("idle");
      })
      .catch(() => active && setStatus("failed"));

    return () => {
      active = false;
    };
  }, [key, retry]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadMore = useCallback(async () => {
    setStatus("more");
    try {
      const { data } = await request(feed.page + 1);
      if (activeKey.current !== key) return;
      setFeed((f) => ({
        ...f,
        pages: [...f.pages, data.data ?? []],
        page: f.page + 1,
        hasNext: Boolean(data.pagination?.hasNextPage),
      }));
      setStatus("idle");
    } catch {
      if (activeKey.current === key) setStatus("moreFailed");
    }
  }, [request, feed.page, key]);

  const ready = feed.key === key && status !== "loading" && status !== "failed";

  // Load the next page shortly before the user reaches the bottom.
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !ready || status !== "idle" || !feed.hasNext) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        loadMore();
      },
      { rootMargin: "400px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ready, status, feed.hasNext, loadMore]);

  const submit = (text: string) => {
    const next = text.trim();
    setQuery(next);
    if (next) {
      const list = [next, ...recent.filter((r) => r !== next)].slice(0, 6);
      setRecent(list);
      try {
        localStorage.setItem(RECENT, JSON.stringify(list));
      } catch {}
    }
    router.push(`?search=${encodeURIComponent(next)}`);
  };

  const speak = () => {
    const w = window as any;
    const recognition = new (w.SpeechRecognition || w.webkitSpeechRecognition)();
    recognition.lang = "en-IN";
    recognition.interimResults = true; // show words while the person is still talking
    recognition.onresult = (e: any) => {
      const results = Array.from(e.results) as any[];
      const text = results.map((x) => x[0].transcript).join("");
      setVoice((v) => v && { ...v, text });
      if (results[results.length - 1].isFinal) {
        setVoice(null);
        submit(text);
      }
    };
    recognition.onspeechstart = () => setVoice((v) => v && { ...v, hearing: true });
    recognition.onspeechend = () => setVoice((v) => v && { ...v, hearing: false });
    recognition.onerror = (e: any) =>
      setVoice((v) =>
        v && {
          ...v,
          error:
            e.error === "not-allowed"
              ? "Microphone is blocked. Allow it in your browser settings."
              : "Could not hear you. Close this and try again.",
        }
      );
    // Keep the panel open only if there is an error to read.
    recognition.onend = () => setVoice((v) => (v?.error ? v : null));
    voiceRef.current = recognition;
    setVoice({ text: "", error: "", hearing: false });
    recognition.start();
  };

  const stopVoice = () => {
    const recognition = voiceRef.current;
    if (recognition) {
      recognition.onresult = null;
      recognition.abort();
    }
    setVoice(null);
  };

  // Stop the microphone if the person leaves the page.
  useEffect(() => () => voiceRef.current?.abort(), []);

  const listening = Boolean(voice && !voice.error);


  useEffect(() => {
    if (!listening || !window.matchMedia("(pointer: fine)").matches) return;
    let stopped = false;
    let frame = 0;
    let stream: MediaStream | undefined;
    let audio: AudioContext | undefined;

    navigator.mediaDevices
      ?.getUserMedia({ audio: true })
      .then((input) => {
        if (stopped) return input.getTracks().forEach((t) => t.stop());
        stream = input;
        audio = new AudioContext();
        const analyser = audio.createAnalyser();
        analyser.fftSize = 64;
        audio.createMediaStreamSource(input).connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        const draw = () => {
          analyser.getByteFrequencyData(data);
          Array.from(bars.current?.children ?? []).forEach((bar, i) => {
            const el = bar as HTMLElement;
            el.style.animation = "none";
            el.style.transform = `scaleY(${Math.max(0.12, data[i + 1] / 255)})`;
          });
          frame = requestAnimationFrame(draw);
        };
        draw();
      })
      .catch(() => {}); // the CSS animation stays as the fallback

    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((t) => t.stop());
      audio?.close();
    };
  }, [listening]);

  const all = feed.pages.flat();
  const plain = Boolean(search) || category !== "All" || sort !== "none" || maxPrice !== null;
  // Number of category sections before each page, so the layout cycle carries on across pages.
  const starts = feed.pages.map((_, i) =>
    feed.pages.slice(0, i).reduce((sum, items) => {
      const names = items.map((p) => p.category);
      return sum + new Set(names.filter((n) => names.filter((m) => m === n).length >= 3)).size;
    }, 0)
  );
  const chip = "shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur sm:px-8">
        <div className="mx-auto max-w-[1600px] space-y-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              aria-label="Back to dashboard"
              className="shrink-0 rounded-full p-2.5 ring-1 ring-slate-200 hover:bg-slate-100"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit(query);
              }}
              className="flex min-w-0 flex-1 items-center gap-1 rounded-full bg-slate-100 py-1 pl-4 pr-1 focus-within:bg-white focus-within:ring-2 focus-within:ring-[#0F2A6B]"
            >
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search all products"
                aria-label="Search products"
                enterKeyHint="search"
                className="min-w-0 flex-1 bg-transparent text-base outline-none"
              />
              {query && (
                <button type="button" onClick={() => submit("")} aria-label="Clear search" className="p-2">
                  <X className="h-4 w-4" />
                </button>
              )}
              {canSpeak && (
                <button type="button" onClick={speak} aria-label="Search by voice" className="p-2">
                  <Mic className="h-4 w-4" />
                </button>
              )}
              <button aria-label="Search" className="rounded-full bg-[#0F2A6B] p-2.5 text-white">
                <Search className="h-4 w-4" />
              </button>
            </form>
          </div>

          <div className="flex gap-2 overflow-x-auto">
            {["All", ...categories].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                aria-pressed={category === c}
                className={`${chip} ${category === c ? "bg-[#0F2A6B] text-white" : "bg-slate-100 text-slate-700"}`}
              >
                {c}
                {counts[c] ? <span className="ml-1.5 opacity-70">{counts[c]}</span> : null}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] space-y-8 px-4 py-5 sm:px-8">
        {!search && recent.length > 0 && (
          <div className="flex gap-2 overflow-x-auto" aria-label="Recent searches">
            {recent.map((r) => (
              <button key={r} type="button" onClick={() => submit(r)} className={`${chip} bg-white ring-1 ring-slate-200`}>
                {r}
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <span className="text-slate-500">{ready ? `${all.length} of ${feed.total} products` : ""}</span>
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2">
              <input
                type="range"
                min={0}
                max={Math.max(1, ceiling)}
                value={price ?? Math.max(1, ceiling)}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-32 accent-[#0F2A6B]"
              />
              <span>Up to {money(price ?? ceiling)}</span>
            </label>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort products"
              className="rounded-full bg-white px-3 py-2 ring-1 ring-slate-200"
            >
              <option value="none">Recommended</option>
              <option value="low">Price: low to high</option>
              <option value="high">Price: high to low</option>
            </select>
          </div>
        </div>

        {status === "failed" ? (
          <div className="py-16 text-center">
            <p className="font-bold">Products could not be loaded.</p>
            <button type="button" onClick={() => setRetry((n) => n + 1)} className={`${chip} mt-4 bg-[#0F2A6B] text-white`}>
              Try again
            </button>
          </div>
        ) : !ready ? (
          <Skeleton />
        ) : all.length === 0 ? (
          <div className="py-16 text-center">
            <p className="font-bold">No matching products found</p>
            <p className="mt-1 text-sm text-slate-500">Change the filters, or request it from nearby sellers.</p>
            <button type="button" onClick={() => router.push("/searchBar")} className={`${chip} mt-4 bg-[#0F2A6B] text-white`}>
              Request product
            </button>
          </div>
        ) : plain ? (
          <div className={grid}>{all.map((p) => <Card key={p.id} p={p} />)}</div>
        ) : (
          feed.pages.map((items, i) => <Mixed key={`${key}-${i}`} items={items} seed={seed} start={starts[i]} />)
        )}

        {status === "more" && <Skeleton />}
        {status === "moreFailed" && (
          <div className="text-center">
            <button type="button" onClick={loadMore} className={`${chip} bg-[#0F2A6B] text-white`}>
              Loading failed. Try again
            </button>
          </div>
        )}
        {ready && !feed.hasNext && all.length > 0 && (
          <p className="text-center text-sm text-slate-500">You’ve seen all products.</p>
        )}
        <div ref={sentinel} className="h-px" />
      </main>

      {voice && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Voice search"
          className="fixed inset-0 z-30 flex flex-col items-center justify-center gap-8 bg-[#0A1A44]/95 px-6 text-center text-white"
        >
          <style>{`@keyframes voice-bar { 0%, 100% { transform: scaleY(.15) } 50% { transform: scaleY(1) } }`}</style>
          {!voice.error && (
            <div ref={bars} aria-hidden="true" className="flex h-28 items-center gap-1.5">
              {Array.from({ length: 15 }, (_, i) => (
                <span
                  key={i}
                  className="h-full w-2 rounded-full bg-sky-300 motion-reduce:!animate-none"
                  style={{
                    transform: "scaleY(.15)",
                    animation: `voice-bar ${voice.hearing ? 0.5 : 1.4}s ease-in-out ${i * 0.08}s infinite`,
                  }}
                />
              ))}
            </div>
          )}
          <p aria-live="polite" className="max-w-md text-2xl font-bold">
            {voice.error || voice.text || "Listening…"}
          </p>
          <button
            type="button"
            autoFocus
            onClick={stopVoice}
            className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#0A1A44]"
          >
            {voice.error ? "Close" : "Stop"}
          </button>
        </div>
      )}
    </div>
  );
}

export default function ProductSearch() {
  return (
    <Suspense fallback={<div className="p-4"><Skeleton /></div>}>
      <Results />
    </Suspense>
  );
}