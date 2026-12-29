"use client";

import { useState } from "react";
import { MapPin, X } from "lucide-react";

interface ProximityBannerProps {
  buyerName: string;
  distance: string;
}

export default function ProximityBanner({
  buyerName,
  distance,
}: ProximityBannerProps) {
  const [visible, setVisible] = useState(true);

  if (!visible) return null;

  return (
    <div className="mx-auto flex max-w-3xl items-center gap-3 rounded-2xl border border-blue-200/80 bg-gradient-to-r from-blue-50 via-sky-50/80 to-indigo-50/50 px-3.5 py-2.5 shadow-xs">
      <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs shadow-blue-600/20">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-xl bg-blue-400 opacity-30" />
        <MapPin size={15} strokeWidth={2.2} aria-hidden="true" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-semibold text-slate-900 sm:text-[13px]">
          Nearby order request from {buyerName}
        </p>
        <p className="mt-0.5 truncate text-[11px] text-slate-600">
          Buyer is{" "}
          <span className="font-semibold text-blue-700">{distance}</span> away
          and ready to order
        </p>
      </div>

      <button
        type="button"
        onClick={() => setVisible(false)}
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/80 hover:text-slate-600"
        aria-label="Dismiss notification"
      >
        <X size={15} />
      </button>
    </div>
  );
}
