"use client";

import { useState } from "react";
import { Receipt, Check, X } from "lucide-react";
import { OrderRequest } from "@/types/inbox";

interface OrderCardProps {
  order: OrderRequest;
  onAccept?: () => void;
  onDecline?: () => void;
}

export default function OrderCard({
  order,
  onAccept,
  onDecline,
}: OrderCardProps) {
  const [status, setStatus] = useState<"pending" | "accepted" | "declined">(
    "pending"
  );

  const handleAccept = () => {
    setStatus("accepted");
    onAccept?.();
  };

  const handleDecline = () => {
    setStatus("declined");
    onDecline?.();
  };

  return (
    <div className="mt-2 w-full min-w-[240px] max-w-[300px] overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
            <Receipt size={13} strokeWidth={2.2} aria-hidden="true" />
          </div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-700">
            Order request
          </span>
        </div>

        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium tabular-nums text-slate-500 ring-1 ring-slate-200/70">
          {order.items.length} {order.items.length === 1 ? "item" : "items"}
        </span>
      </div>

      {/* Items */}
      <div className="px-3.5 py-3">
        <div className="space-y-2">
          {order.items.map((item, i) => (
            <div
              key={i}
              className="flex items-center justify-between gap-3 text-[13px]"
            >
              <span className="truncate text-slate-700">{item.name}</span>
              <span className="shrink-0 font-medium tabular-nums text-slate-900">
                ₹{item.price}
              </span>
            </div>
          ))}
        </div>

        {/* Total */}
        <div className="mt-3 flex items-center justify-between border-t border-dashed border-slate-200 pt-2.5">
          <span className="text-xs font-medium text-slate-500">Total</span>
          <span className="text-sm font-semibold tabular-nums text-slate-900">
            ₹{order.total}
          </span>
        </div>

        {/* Actions / Status */}
        {status === "pending" && (
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={handleAccept}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-2 text-xs font-semibold text-white shadow-xs shadow-blue-600/20 transition hover:bg-blue-700 active:scale-[0.98]"
            >
              <Check size={13} strokeWidth={2.5} />
              Accept
            </button>
            <button
              type="button"
              onClick={handleDecline}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98]"
            >
              <X size={13} strokeWidth={2.2} />
              Decline
            </button>
          </div>
        )}

        {status === "accepted" && (
          <div className="mt-3 flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200/80 bg-emerald-50 py-2 text-xs font-semibold text-emerald-700">
            <Check size={14} strokeWidth={2.5} />
            Order accepted
          </div>
        )}

        {status === "declined" && (
          <div className="mt-3 flex items-center justify-center gap-1.5 rounded-xl border border-rose-200/80 bg-rose-50 py-2 text-xs font-semibold text-rose-600">
            <X size={14} strokeWidth={2.5} />
            Order declined
          </div>
        )}
      </div>
    </div>
  );
}
