"use client";

import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Clock,
  MapPin,
  Package,
  Store,
} from "lucide-react";
import {
  ShopSummary,
  formatDistance,
  formatPrice,
  getCategoryGradient,
  getInitials,
  sizedImage,
} from "@/types/shop";
import ShopCommunicationBar from "./ShopCommunicationBar";

type Props = {
  shop: ShopSummary;
  index?: number;
};

export default function ShopCard({ shop, index = 0 }: Props) {
  const router = useRouter();
  const distanceLabel = formatDistance(shop.distance_meters);
  const gradient = getCategoryGradient(shop.shopCategory);

  const openShop = () => {
    router.push(`/shop/${shop.id}`);
  };

  return (
    <article
      onClick={openShop}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openShop();
        }
      }}
      role="link"
      tabIndex={0}
      aria-label={`Open ${shop.shopName}`}
      style={{ animationDelay: `${Math.min(index * 55, 360)}ms` }}
      className="group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(10,26,68,0.06)] transition duration-300 hover:-translate-y-1.5 hover:border-blue-300/80 hover:shadow-[0_20px_40px_-16px_rgba(15,42,107,0.28)] focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/30"
    >
      {/* Banner */}
      <div className={`relative h-28 w-full overflow-hidden bg-gradient-to-br ${gradient}`}>
        {shop.bannerImage ? (
          <img
            src={sizedImage(shop.bannerImage, 900)}
            alt=""
            className="h-full w-full object-cover opacity-85 transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div
            className="absolute inset-0 opacity-[0.12]"
            style={{
              backgroundImage:
                "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
              backgroundSize: "18px 18px",
            }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent" />

        {/* Top badges */}
        <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <span className="truncate rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white ring-1 ring-inset ring-white/25 backdrop-blur-md">
            {shop.shopCategory || "Local Shop"}
          </span>

          {distanceLabel && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#0A1A44] shadow-sm">
              <MapPin className="h-3 w-3 text-[#1E3A8A]" />
              {distanceLabel}
            </span>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="relative flex flex-1 flex-col px-5 pb-5 pt-0">
        {/* Overlapping avatar */}
        <div className="-mt-7 mb-3 flex items-end justify-between">
          <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl border-[3px] border-white bg-gradient-to-br from-[#0A1A44] to-[#1E3A8A] text-base font-extrabold text-white shadow-md shadow-blue-950/20">
            {shop.owner.profileImage ? (
              <img
                src={sizedImage(shop.owner.profileImage, 200)}
                alt={shop.shopName}
                className="h-full w-full object-cover"
              />
            ) : (
              getInitials(shop.shopName)
            )}
          </div>

          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
            <Package className="h-3 w-3 text-[#1E3A8A]" />
            {shop.productCount} {shop.productCount === 1 ? "item" : "items"}
          </span>
        </div>

        {/* Name & Address */}
        <div className="mb-3">
          <h3 className="flex items-center gap-1.5 truncate text-lg font-extrabold tracking-tight text-slate-900 transition group-hover:text-[#0F2A6B]">
            <span className="truncate">{shop.shopName}</span>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 transition duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#1E3A8A]" />
          </h3>
          <p className="mt-1 flex items-start gap-1.5 text-xs leading-relaxed text-slate-500">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="line-clamp-2">{shop.shopAddress}</span>
          </p>
          {shop.openingHours && (
            <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <Clock className="h-3 w-3 shrink-0" />
              <span className="truncate">{shop.openingHours}</span>
            </p>
          )}
        </div>

        {/* Preview products strip */}
        {shop.previewProducts.length > 0 ? (
          <div className="mb-4 grid grid-cols-3 gap-2">
            {shop.previewProducts.map((prod) => (
              <div
                key={prod.id}
                className="relative aspect-square overflow-hidden rounded-xl border border-slate-100 bg-slate-50"
              >
                {prod.image ? (
                  <img
                    src={sizedImage(prod.image, 320)}
                    alt={prod.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-slate-300">
                    <Store className="h-5 w-5" />
                  </div>
                )}
                <span className="absolute bottom-1 left-1 rounded-md bg-black/65 px-1.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                  {formatPrice(prod.price)}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="mb-4 flex items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 py-4 text-xs text-slate-400">
            Visit shop to view updates &amp; message seller
          </div>
        )}

        {/* Footer actions */}
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
          <ShopCommunicationBar shop={shop} variant="compact" />

          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0F2A6B] transition group-hover:translate-x-0.5">
            Visit shop
            <ArrowUpRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </article>
  );
}
