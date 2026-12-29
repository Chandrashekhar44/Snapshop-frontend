"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  BadgeCheck,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  Navigation,
  Package,
  Phone,
  Search,
  ShoppingBag,
  Store,
  User as UserIcon,
  X,
} from "lucide-react";
import axios from "@/lib/axios";
import ShopsHeader from "@/components/shops/ShopsHeader";
import ShopCommunicationBar, {
  InstagramIcon,
  WhatsAppIcon,
} from "@/components/shops/ShopCommunicationBar";
import { ShopDetailSkeleton } from "@/components/shops/ShopSkeletons";
import {
  ShopDetail,
  ShopProduct,
  ShopStats,
  buildGoogleMapsUrl,
  buildInstagramUrl,
  buildOsmEmbedUrl,
  buildWhatsAppUrl,
  formatDistance,
  formatMemberSince,
  formatPrice,
  getCategoryGradient,
  getInitials,
  sizedImage,
} from "@/types/shop";
import Image from "next/image";

export default function DedicatedShopPage() {
  const params = useParams();
  const router = useRouter();
  const sellerId = Number(params?.id);

  const [shop, setShop] = useState<ShopDetail | null>(null);
  const [stats, setStats] = useState<ShopStats | null>(null);
  const [products, setProducts] = useState<ShopProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [tab, setTab] = useState<"products" | "about">("products");
  const [productQuery, setProductQuery] = useState("");
  const [productCategory, setProductCategory] = useState("All");
  const [sort, setSort] = useState<"newest" | "price-asc" | "price-desc">("newest");

  useEffect(() => {
    if (!Number.isInteger(sellerId) || sellerId <= 0) {
      setError("Invalid shop link.");
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    const load = async (lat?: number, lng?: number) => {
      try {
        const queryParams: Record<string, number> = {};
        if (lat != null && lng != null) {
          queryParams.lat = lat;
          queryParams.lng = lng;
        }

        const res = await axios.get(`/api/products/shop/${sellerId}`, {
          params: queryParams,
          withCredentials: true,
        });

        if (!active) return;
        const payload = res.data?.data;
        setShop(payload?.shop ?? null);
        setStats(payload?.stats ?? null);
        setProducts(Array.isArray(payload?.products) ? payload.products : []);
      } catch (err: any) {
        if (!active) return;
        const msg =
          err?.response?.status === 404
            ? "This shop doesn't exist or may have been removed."
            : err?.response?.data?.message || "Could not load this shop right now.";
        setError(msg);
      } finally {
        if (active) setLoading(false);
      }
    };

    if (typeof window !== "undefined" && "geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => load(pos.coords.latitude, pos.coords.longitude),
        () => load(),
        { enableHighAccuracy: false, timeout: 4000, maximumAge: 120000 }
      );
    } else {
      load();
    }

    return () => {
      active = false;
    };
  }, [sellerId]);

  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      const matchesCategory =
        productCategory === "All" ||
        p.category.toLowerCase() === productCategory.toLowerCase();
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });

    if (sort === "price-asc") {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sort === "price-desc") {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return [...list].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [products, productQuery, productCategory, sort]);

  if (loading) {
    return <ShopDetailSkeleton />;
  }

  if (error || !shop) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900">
        <ShopsHeader backHref="/shops" backLabel="All Shops" title="Shop not found" />
        <div className="mx-auto flex max-w-lg flex-col items-center px-6 py-24 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-200 text-slate-500">
            <Store className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">Shop unavailable</h1>
          <p className="mt-2 text-sm text-slate-500">
            {error || "We couldn't find the shop you're looking for."}
          </p>
          <button
            type="button"
            onClick={() => router.push("/shops")}
            className="mt-6 rounded-xl bg-gradient-to-r from-[#0A1A44] to-[#1E3A8A] px-6 py-3 text-sm font-bold text-white shadow-md transition hover:opacity-95"
          >
            Browse nearby shops
          </button>
        </div>
      </div>
    );
  }

  const distanceLabel = formatDistance(shop.distance_meters);
  const gradient = getCategoryGradient(shop.shopCategory);
  const mapsUrl = buildGoogleMapsUrl(shop.latitude, shop.longitude, shop.shopAddress);
  const hasCoords =
    shop.latitude != null &&
    shop.longitude != null &&
    Number.isFinite(shop.latitude) &&
    Number.isFinite(shop.longitude);
  const productCategories = ["All", ...(stats?.categories ?? [])];

  return (
    <div className="min-h-screen bg-slate-50 pb-24 text-slate-900 md:pb-12">
      <ShopsHeader backHref="/shops" backLabel="All Shops" title={shop.shopName} />

      {/* Cover Banner */}
      <div className={`relative h-48 w-full overflow-hidden bg-gradient-to-br sm:h-64 ${gradient}`}>
        {shop.bannerImage ? (
          <img
            src={sizedImage(shop.bannerImage, 1600)}
            alt={`${shop.shopName} cover`}
            className="h-full w-full object-cover opacity-90"
          />
        ) : (
          <>
            <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-blue-400/25 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 left-12 h-72 w-72 rounded-full bg-sky-300/20 blur-3xl" />
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.1]"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
                backgroundSize: "24px 24px",
              }}
            />
          </>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent" />
      </div>

      {/* Main Container */}
      <main className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Shop Identity Card */}
        <section className="relative -mt-16 rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              {/* Shop Logo / Avatar */}
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-3xl border-4 border-white bg-gradient-to-br from-[#0A1A44] to-[#1E3A8A] text-2xl font-black text-white shadow-lg shadow-blue-950/25 sm:h-24 sm:w-24">
                {shop.owner.profileImage ? (
                  <img
                    src={sizedImage(shop.owner.profileImage, 300)}
                    alt={shop.shopName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  getInitials(shop.shopName)
                )}
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#0F2A6B] ring-1 ring-inset ring-blue-200">
                    <Store className="h-3 w-3" />
                    {shop.shopCategory || "Local Shop"}
                  </span>

                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    Local seller
                  </span>

                  {distanceLabel && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                      <MapPin className="h-3 w-3 text-[#1E3A8A]" />
                      {distanceLabel}
                    </span>
                  )}
                </div>

                <h1 className="mt-2.5 break-words text-2xl font-black tracking-[-0.03em] text-slate-950 sm:text-4xl">
                  {shop.shopName}
                </h1>

                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 sm:text-sm">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
                    <span>{shop.shopAddress}</span>
                  </span>

                  {shop.openingHours && (
                    <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                      <Clock className="h-4 w-4 shrink-0" />
                      {shop.openingHours}
                    </span>
                  )}
                </div>

                {shop.bio && (
                  <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
                    {shop.bio}
                  </p>
                )}
              </div>
            </div>

            {/* Shop Stats Mini-Strip */}
            <div className="grid shrink-0 grid-cols-3 gap-2 rounded-2xl border border-slate-100 bg-slate-50 p-3 sm:min-w-[260px]">
              <div className="px-2 text-center">
                <p className="text-xl font-black tabular-nums text-[#0A1A44]">
                  {stats?.productCount ?? products.length}
                </p>
                <p className="text-[11px] font-semibold text-slate-500">Products</p>
              </div>
              <div className="border-x border-slate-200 px-2 text-center">
                <p className="text-xl font-black tabular-nums text-[#0A1A44]">
                  {stats?.orderCount ?? 0}
                </p>
                <p className="text-[11px] font-semibold text-slate-500">Orders</p>
              </div>
              <div className="px-2 text-center">
                <p className="text-xl font-black tabular-nums text-emerald-600">
                  {stats?.completedOrderCount ?? 0}
                </p>
                <p className="text-[11px] font-semibold text-slate-500">Completed</p>
              </div>
            </div>
          </div>

          {/* Dedicated Communication Icons Bar */}
          <div className="mt-6 border-t border-slate-100 pt-5">
            <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Connect with {shop.shopName}
            </p>
            <ShopCommunicationBar shop={shop} variant="full" />
          </div>
        </section>

        {/* Storefront Tabs */}
        <div className="mt-6 flex items-center gap-2 border-b border-slate-200">
          <button
            type="button"
            onClick={() => setTab("products")}
            className={`relative inline-flex items-center gap-2 px-4 py-3 text-sm font-bold transition ${
              tab === "products"
                ? "text-[#0A1A44]"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Package className="h-4 w-4" />
            Products
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                tab === "products"
                  ? "bg-blue-100 text-[#0F2A6B]"
                  : "bg-slate-200/80 text-slate-600"
              }`}
            >
              {products.length}
            </span>
            {tab === "products" && (
              <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[#0A1A44]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setTab("about")}
            className={`relative inline-flex items-center gap-2 px-4 py-3 text-sm font-bold transition ${
              tab === "about"
                ? "text-[#0A1A44]"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Store className="h-4 w-4" />
            About &amp; Contact
            {tab === "about" && (
              <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[#0A1A44]" />
            )}
          </button>
        </div>

        {/* Products Tab */}
        {tab === "products" && (
          <section className="mt-6 space-y-5">
            {products.length > 0 && (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1 sm:max-w-sm">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={productQuery}
                    onChange={(e) => setProductQuery(e.target.value)}
                    placeholder={`Search inside ${shop.shopName}...`}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-8 text-sm outline-none transition focus:border-[#0F2A6B] focus:ring-2 focus:ring-blue-500/15"
                  />
                  {productQuery && (
                    <button
                      type="button"
                      onClick={() => setProductQuery("")}
                      aria-label="Clear filter"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={sort}
                    onChange={(e) =>
                      setSort(e.target.value as "newest" | "price-asc" | "price-desc")
                    }
                    aria-label="Sort shop products"
                    className="h-10 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 outline-none focus:border-[#0F2A6B]"
                  >
                    <option value="newest">Newest arrivals</option>
                    <option value="price-asc">Price: low to high</option>
                    <option value="price-desc">Price: high to low</option>
                  </select>
                </div>
              </div>
            )}

            {productCategories.length > 2 && (
              <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                {productCategories.map((cat) => {
                  const active = productCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setProductCategory(cat)}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "bg-[#0A1A44] text-white shadow-sm"
                          : "border border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:text-[#0F2A6B]"
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            )}

            {filteredProducts.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-white px-6 py-16 text-center">
                <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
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
                <h3 className="text-base font-bold text-slate-800">
                  {products.length === 0
                    ? "No products listed yet"
                    : "No matching products"}
                </h3>
                <p className="mt-1 max-w-sm text-sm text-slate-500">
                  {products.length === 0
                    ? `Message ${shop.shopName} directly using the chat button above to ask about availability.`
                    : "Try a different keyword or clear the category filter."}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {filteredProducts.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => router.push(`/product/${product.id}`)}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg hover:shadow-blue-950/10 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/25"
                  >
                    <div className="relative aspect-[4/5] w-full overflow-hidden bg-slate-100">
                      {product.images?.[0] ? (
                        <img
                          src={sizedImage(product.images[0], 600)}
                          alt={product.name}
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-300">
                          <Package className="h-8 w-8" />
                        </div>
                      )}
                      <span className="absolute left-2.5 top-2.5 rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-bold text-slate-700 shadow-sm backdrop-blur">
                        {product.category}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-3.5">
                      <h3 className="line-clamp-2 text-sm font-bold text-slate-900 group-hover:text-[#0F2A6B]">
                        {product.name}
                      </h3>
                      <p className="mt-auto pt-2 text-base font-black tabular-nums text-[#0A1A44]">
                        {formatPrice(product.price)}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === "about" && (
          <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-5">
            <div className="space-y-5 lg:col-span-2">
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-base font-extrabold text-slate-900">About this shop</h2>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  {shop.bio ||
                    `${shop.shopName} is a local ${
                      shop.shopCategory || "neighborhood"
                    } storefront on SnapShop. Reach out directly to check live stock, pricing, or pickup options.`}
                </p>

                <dl className="mt-5 space-y-3 border-t border-slate-100 pt-5 text-sm">
                  <div className="flex items-start gap-3">
                    <UserIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#1E3A8A]" />
                    <div>
                      <dt className="text-xs font-semibold text-slate-400">Owner</dt>
                      <dd className="font-semibold text-slate-800">{shop.owner.username}</dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#1E3A8A]" />
                    <div>
                      <dt className="text-xs font-semibold text-slate-400">Member since</dt>
                      <dd className="font-semibold text-slate-800">
                        {formatMemberSince(shop.createdAt)}
                      </dd>
                    </div>
                  </div>

                  {shop.openingHours && (
                    <div className="flex items-start gap-3">
                      <Clock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <div>
                        <dt className="text-xs font-semibold text-slate-400">Opening hours</dt>
                        <dd className="font-semibold text-slate-800">{shop.openingHours}</dd>
                      </div>
                    </div>
                  )}

                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <div>
                      <dt className="text-xs font-semibold text-slate-400">Orders fulfilled</dt>
                      <dd className="font-semibold text-slate-800">
                        {stats?.completedOrderCount ?? 0} completed
                      </dd>
                    </div>
                  </div>
                </dl>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-base font-extrabold text-slate-900">Contact channels</h2>
                <div className="mt-4 space-y-2.5 text-sm">
                  <a
                    href={`mailto:${shop.owner.email}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 transition hover:border-blue-200 hover:bg-blue-50"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Mail className="h-4 w-4 shrink-0 text-[#1E3A8A]" />
                      <span className="truncate font-medium text-slate-800">
                        {shop.owner.email}
                      </span>
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  </a>

                  {shop.phone && (
                    <a
                      href={`tel:${shop.phone}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-emerald-100 bg-emerald-50/70 px-3.5 py-2.5 transition hover:bg-emerald-100/70"
                    >
                      <span className="flex items-center gap-2.5">
                        <Phone className="h-4 w-4 shrink-0 text-emerald-700" />
                        <span className="font-medium text-emerald-900">{shop.phone}</span>
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    </a>
                  )}

                  {shop.whatsapp && (
                    <a
                      href={buildWhatsAppUrl(shop.whatsapp, shop.shopName)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-3 rounded-xl border border-green-100 bg-green-50/70 px-3.5 py-2.5 transition hover:bg-green-100/70"
                    >
                      <span className="flex items-center gap-2.5 font-medium text-green-900">
                        <WhatsAppIcon className="h-4 w-4 shrink-0 text-green-700" />
                        <span>WhatsApp: {shop.whatsapp}</span>
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-green-600" />
                    </a>
                  )}

                  {shop.instagram && (
                    <a
                      href={buildInstagramUrl(shop.instagram)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-3 rounded-xl border border-pink-100 bg-pink-50/70 px-3.5 py-2.5 transition hover:bg-pink-100/70"
                    >
                      <span className="flex items-center gap-2.5">
                        <InstagramIcon className="h-4 w-4 shrink-0 text-pink-600" />
                        <span className="font-medium text-pink-900">{shop.instagram}</span>
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-pink-600" />
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* Right column: Location & Map */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">Shop location</h2>
                  <p className="mt-0.5 text-sm text-slate-500">{shop.shopAddress}</p>
                </div>

                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A1A44] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#1E3A8A]"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  Get directions
                </a>
              </div>

              {hasCoords ? (
                <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                  <iframe
                    title={`${shop.shopName} location map`}
                    src={buildOsmEmbedUrl(shop.latitude!, shop.longitude!)}
                    className="h-80 w-full border-0 sm:h-96"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              ) : (
                <div className="mt-4 flex h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 text-center">
                  <MapPin className="mb-2 h-8 w-8 text-slate-400" />
                  <p className="text-sm font-semibold text-slate-700">{shop.shopAddress}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Exact map pin isn&apos;t set yet — click Get directions to search in Maps.
                  </p>
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      {/* Sticky mobile quick-contact bar */}
      <ShopCommunicationBar shop={shop} variant="sticky" />
    </div>
  );
}
