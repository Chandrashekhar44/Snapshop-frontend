"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Crosshair,
  Loader2,
  MapPin,
  Radar,
  RefreshCw,
  Search,
  Store,
  X,
} from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import axios from "@/lib/axios";
import ShopsHeader from "@/components/shops/ShopsHeader";
import RadiusControls from "@/components/shops/RadiusControls";
import ShopCard from "@/components/shops/ShopCard";
import { ShopCardSkeletonGrid } from "@/components/shops/ShopSkeletons";
import {
  NearbyShopsMeta,
  RADIUS_PRESETS,
  ShopSummary,
} from "@/types/shop";

type Coords = { lat: number; lng: number };

const DEFAULT_RADIUS_KM = 5;

const primaryBtn =
  "inline-flex items-center justify-center gap-2 rounded-full bg-indigo-600 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:bg-indigo-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 disabled:opacity-60";

const secondaryBtn =
  "inline-flex items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400";

const statePanel =
  "flex flex-col items-center justify-center rounded-[2rem] border bg-white px-6 py-16 text-center shadow-[0_2px_24px_-8px_rgba(30,41,90,0.12)]";

export default function NearbyShopsPage() {
  const [query, setQuery] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [radiusKm, setRadiusKm] = useState(DEFAULT_RADIUS_KM);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sort, setSort] = useState<"distance" | "products" | "newest">("distance");
  const [categories, setCategories] = useState<string[]>([]);

  const [coords, setCoords] = useState<Coords | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);

  const [shops, setShops] = useState<ShopSummary[]>([]);
  const [meta, setMeta] = useState<NearbyShopsMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const initializedRef = useRef(false);

  const fetchShops = useCallback(
    async (opts: {
      coords?: Coords | null;
      radiusKm: number;
      query: string;
      category: string;
      sort: "distance" | "products" | "newest";
    }) => {
      setLoading(true);
      setError(null);

      try {
        const params: Record<string, string | number> = {
          radius: opts.radiusKm,
          sort: opts.sort,
        };

        if (opts.coords) {
          params.lat = opts.coords.lat;
          params.lng = opts.coords.lng;
        }
        if (opts.query.trim()) {
          params.query = opts.query.trim();
        }
        if (opts.category && opts.category !== "All") {
          params.category = opts.category;
        }

        const res = await axios.get("/api/products/nearby-shops", {
          params,
          withCredentials: true,
        });

        const payload = res.data?.data;
        setShops(Array.isArray(payload?.shops) ? payload.shops : []);
        setMeta(payload?.meta ?? null);
        setHasSearched(true);
      } catch (err: any) {
        const message =
          err?.response?.data?.message ||
          "Could not load nearby shops. Please check your location and try again.";
        setError(message);
        setShops([]);
        setHasSearched(true);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const requestBrowserLocation = useCallback(
    (silent = false): Promise<Coords | null> => {
      return new Promise((resolve) => {
        if (typeof window === "undefined" || !("geolocation" in navigator)) {
          if (!silent) {
            toast({
              title: "GPS unavailable",
              description: "Geolocation is not supported in this browser.",
              variant: "destructive",
            });
          }
          resolve(null);
          return;
        }

        setLocating(true);
        setLocationNotice(null);

        navigator.geolocation.getCurrentPosition(
          (position) => {
            const next: Coords = {
              lat: position.coords.latitude,
              lng: position.coords.longitude,
            };
            setCoords(next);
            setLocating(false);
            if (!silent) {
              toast({ title: "Location updated", description: "Using your live GPS position." });
            }
            resolve(next);
          },
          (geoErr) => {
            setLocating(false);
            if (!silent) {
              if (geoErr.code === geoErr.PERMISSION_DENIED) {
                setLocationNotice(
                  "GPS permission was denied — falling back to your saved profile location."
                );
                toast({
                  title: "Using saved location",
                  description: "GPS permission was denied, falling back to your profile location.",
                });
              } else {
                setLocationNotice(
                  "Could not detect GPS right now — falling back to your saved profile location."
                );
              }
            }
            resolve(null);
          },
          {
            enableHighAccuracy: false,
            timeout: 7000,
            maximumAge: 120000,
          }
        );
      });
    },
    []
  );

  // Load distinct shop categories once
  useEffect(() => {
    let active = true;
    axios
      .get("/api/products/shops/categories", { withCredentials: true })
      .then((res) => {
        if (active && Array.isArray(res.data?.data)) {
          setCategories(res.data.data);
        }
      })
      .catch(() => {
        // Non-critical — filters remain usable with "All"
      });
    return () => {
      active = false;
    };
  }, []);

  // Initial search: try GPS silently, fallback automatically to saved profile location on backend
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    (async () => {
      const gps = await requestBrowserLocation(true);
      await fetchShops({
        coords: gps,
        radiusKm: DEFAULT_RADIUS_KM,
        query: "",
        category: "All",
        sort: "distance",
      });
    })();
  }, [fetchShops, requestBrowserLocation]);

  // Refetch when radius, category, or sort changes after initial load
  const prevFiltersRef = useRef({
    radiusKm: DEFAULT_RADIUS_KM,
    selectedCategory: "All",
    sort: "distance" as "distance" | "products" | "newest",
    activeQuery: "",
  });

  useEffect(() => {
    if (!hasSearched) return;
    const prev = prevFiltersRef.current;
    if (
      prev.radiusKm === radiusKm &&
      prev.selectedCategory === selectedCategory &&
      prev.sort === sort &&
      prev.activeQuery === activeQuery
    ) {
      return;
    }
    prevFiltersRef.current = { radiusKm, selectedCategory, sort, activeQuery };

    const timer = setTimeout(() => {
      fetchShops({
        coords,
        radiusKm,
        query: activeQuery,
        category: selectedCategory,
        sort,
      });
    }, 180);

    return () => clearTimeout(timer);
  }, [radiusKm, selectedCategory, sort, activeQuery, coords, hasSearched, fetchShops]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    setActiveQuery(trimmed);
    prevFiltersRef.current = {
      radiusKm,
      selectedCategory,
      sort,
      activeQuery: trimmed,
    };
    fetchShops({
      coords,
      radiusKm,
      query: trimmed,
      category: selectedCategory,
      sort,
    });
  };

  const handleUseMyLocation = async () => {
    const gps = await requestBrowserLocation(false);
    await fetchShops({
      coords: gps ?? coords,
      radiusKm,
      query: activeQuery,
      category: selectedCategory,
      sort,
    });
  };

  const handleExpandRadius = () => {
    const next = RADIUS_PRESETS.find((r) => r > radiusKm) ?? 50;
    setRadiusKm(next);
  };

  const clearSearch = () => {
    setQuery("");
    setActiveQuery("");
  };

  const refetch = () =>
    fetchShops({
      coords,
      radiusKm,
      query: activeQuery,
      category: selectedCategory,
      sort,
    });

  return (
    <div className="min-h-screen bg-[#f5f6fb] text-slate-900 antialiased">
      <ShopsHeader backHref="/dashboard" backLabel="Dashboard" title="Nearby Shops" />

      {/* Hero: range rings centred on the user */}
      <section className="relative overflow-hidden bg-gradient-to-b from-indigo-100/80 via-sky-50 to-[#f5f6fb] px-4 pb-10 pt-12 sm:px-6 sm:pt-16">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          {[260, 460, 680, 920].map((size) => (
            <span
              key={size}
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-indigo-300/40"
              style={{ width: size, height: size }}
            />
          ))}
        </div>

        <div className="relative mx-auto max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-indigo-700">
            <Radar className="h-3.5 w-3.5" />
            Hyperlocal shop discovery
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
            Find nearby shops around you
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Pick your radius, browse local storefronts, check what they sell, and reach out
            directly via chat, email, or call.
          </p>

          <form
            onSubmit={handleSearchSubmit}
            className="mx-auto mt-8 flex max-w-2xl flex-col gap-2 rounded-3xl border border-slate-200/80 bg-white p-2 shadow-[0_16px_40px_-16px_rgba(49,46,129,0.3)] focus-within:border-indigo-300 sm:flex-row sm:items-center sm:rounded-full"
          >
            <div className="relative flex flex-1 items-center">
              <Search className="pointer-events-none absolute left-4 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search shop name, category, address or item..."
                aria-label="Search nearby shops"
                className="h-11 w-full rounded-full bg-transparent pl-11 pr-9 text-sm font-medium outline-none placeholder:text-slate-400"
              />
              {query && (
                <button
                  type="button"
                  onClick={clearSearch}
                  aria-label="Clear search"
                  className="absolute right-2 rounded-full p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <button type="submit" disabled={loading} className={`${primaryBtn} h-11 shrink-0 px-6`}>
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Store className="h-4 w-4" />
              )}
              Search Shops
            </button>
          </form>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
              <MapPin className="h-3.5 w-3.5 text-indigo-500" />
              Within:
            </span>
            {RADIUS_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setRadiusKm(preset)}
                aria-pressed={radiusKm === preset}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-bold tabular-nums transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
                  radiusKm === preset
                    ? "border-indigo-600 bg-indigo-600 text-white shadow-md shadow-indigo-500/25"
                    : "border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-indigo-700"
                }`}
              >
                {preset} km
              </button>
            ))}
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl space-y-6 px-4 pb-20 pt-4 sm:px-6">
        {locationNotice && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>{locationNotice}</span>
          </div>
        )}

        <RadiusControls
          radiusKm={radiusKm}
          onRadiusChange={setRadiusKm}
          sort={sort}
          onSortChange={setSort}
          categories={categories}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          locationSource={meta?.locationSource ?? (coords ? "gps" : null)}
          locating={locating}
          onUseMyLocation={handleUseMyLocation}
        />

        {/* Results header */}
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight">
              {loading
                ? "Searching nearby shops..."
                : `${shops.length} ${shops.length === 1 ? "shop" : "shops"} found`}
            </h2>
            <p className="mt-1 text-[13px] text-slate-500">
              Within <strong className="text-slate-700">{radiusKm} km</strong>
              {selectedCategory !== "All" && (
                <>
                  {" "}
                  in <strong className="text-slate-700">{selectedCategory}</strong>
                </>
              )}
              {activeQuery && (
                <>
                  {" "}
                  matching &ldquo;<strong className="text-slate-700">{activeQuery}</strong>&rdquo;
                </>
              )}
              {meta?.locationSource && (
                <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                  <Crosshair className="h-3 w-3" />
                  {meta.locationSource === "gps" ? "Using live GPS" : "Using saved profile location"}
                </span>
              )}
            </p>
          </div>

          {hasSearched && !loading && (
            <button type="button" onClick={refetch} className={`${secondaryBtn} !px-4 !py-2 !text-xs`}>
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
          )}
        </div>

        {/* Grid / Loading / Empty / Error */}
        {loading ? (
          <ShopCardSkeletonGrid count={6} />
        ) : error ? (
          <div className={`${statePanel} border-rose-200`}>
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <AlertCircle className="h-7 w-7" />
            </div>
            <h3 className="text-lg font-bold">Unable to search shops</h3>
            <p className="mt-1.5 max-w-md text-sm text-slate-500">{error}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button type="button" onClick={handleUseMyLocation} className={`${primaryBtn} px-5 py-2.5`}>
                <Crosshair className="h-4 w-4" />
                Enable GPS &amp; Retry
              </button>
              <button type="button" onClick={refetch} className={secondaryBtn}>
                <RefreshCw className="h-4 w-4" />
                Try again
              </button>
            </div>
          </div>
        ) : shops.length === 0 ? (
          <div className={`${statePanel} border-slate-200/80`}>
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 ring-8 ring-indigo-50/50">
              <Store className="h-7 w-7" />
            </div>
            <h3 className="text-lg font-extrabold">No shops within {radiusKm} km</h3>
            <p className="mt-1.5 max-w-md text-sm text-slate-500">
              Try expanding your search radius, clearing the category filter, or using your
              current GPS location.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {radiusKm < 50 && (
                <button type="button" onClick={handleExpandRadius} className={`${primaryBtn} px-5 py-2.5`}>
                  <Radar className="h-4 w-4" />
                  Expand to {RADIUS_PRESETS.find((r) => r > radiusKm) ?? 50} km
                </button>
              )}
              {(selectedCategory !== "All" || activeQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory("All");
                    setQuery("");
                    setActiveQuery("");
                  }}
                  className={secondaryBtn}
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {shops.map((shop, i) => (
              <ShopCard key={shop.id} shop={shop} index={i} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}