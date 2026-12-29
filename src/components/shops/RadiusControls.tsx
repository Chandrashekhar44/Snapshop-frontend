"use client";

import { Crosshair, Loader2, SlidersHorizontal } from "lucide-react";
import { RADIUS_PRESETS } from "@/types/shop";

type Props = {
  radiusKm: number;
  onRadiusChange: (km: number) => void;
  sort: "distance" | "products" | "newest";
  onSortChange: (sort: "distance" | "products" | "newest") => void;
  categories: string[];
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
  locationSource: "gps" | "profile" | null;
  locating: boolean;
  onUseMyLocation: () => void;
};

export default function RadiusControls({
  radiusKm,
  onRadiusChange,
  sort,
  onSortChange,
  categories,
  selectedCategory,
  onCategoryChange,
  locationSource,
  locating,
  onUseMyLocation,
}: Props) {
  const allCategories = ["All", ...categories];

  return (
    <div className="space-y-4">
      {/* Radius slider + GPS + Sort */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        {/* Radius selector */}
        <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
            <SlidersHorizontal className="h-4 w-4 text-[#1E3A8A]" />
            <span>Radius:</span>
            <span className="rounded-lg bg-blue-50 px-2.5 py-0.5 text-sm font-extrabold text-[#0F2A6B] tabular-nums">
              {radiusKm} km
            </span>
          </div>

          <div className="flex flex-1 flex-wrap items-center gap-2">
            <input
              type="range"
              min={1}
              max={50}
              step={1}
              value={radiusKm}
              onChange={(e) => onRadiusChange(Number(e.target.value))}
              aria-label="Search radius in kilometers"
              className="h-2 w-full max-w-[180px] cursor-pointer accent-[#0F2A6B]"
            />
            <div className="flex flex-wrap gap-1.5">
              {RADIUS_PRESETS.map((preset) => {
                const active = radiusKm === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onRadiusChange(preset)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      active
                        ? "bg-[#0A1A44] text-white shadow-sm"
                        : "bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-[#0F2A6B]"
                    }`}
                  >
                    {preset} km
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* GPS & Sort */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onUseMyLocation}
            disabled={locating}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition disabled:opacity-60 ${
              locationSource === "gps"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-[#0F2A6B]"
            }`}
          >
            {locating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Crosshair className="h-3.5 w-3.5" />
            )}
            {locating
              ? "Locating..."
              : locationSource === "gps"
              ? "GPS active"
              : "Use my location"}
          </button>

          <select
            value={sort}
            onChange={(e) =>
              onSortChange(e.target.value as "distance" | "products" | "newest")
            }
            aria-label="Sort shops"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 outline-none transition focus:border-[#0F2A6B] focus:ring-2 focus:ring-blue-500/15"
          >
            <option value="distance">Nearest first</option>
            <option value="products">Most products</option>
            <option value="newest">Newest shops</option>
          </select>
        </div>
      </div>

      {/* Category pills */}
      {allCategories.length > 1 && (
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {allCategories.map((cat) => {
            const active = selectedCategory.toLowerCase() === cat.toLowerCase();
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onCategoryChange(cat)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-gradient-to-r from-[#0F2A6B] to-[#0A1A44] text-white shadow-sm shadow-blue-900/20"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:text-[#0F2A6B]"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
