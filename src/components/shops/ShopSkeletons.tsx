"use client";

export function ShopCardSkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
      role="status"
      aria-label="Loading nearby shops"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
        >
          <div className="h-28 animate-pulse bg-slate-200/80" />
          <div className="px-5 pb-5">
            <div className="-mt-7 mb-3 flex items-end justify-between">
              <div className="h-14 w-14 animate-pulse rounded-2xl border-[3px] border-white bg-slate-300" />
              <div className="h-6 w-16 animate-pulse rounded-full bg-slate-100" />
            </div>
            <div className="h-5 w-2/3 animate-pulse rounded-full bg-slate-200" />
            <div className="mt-2 h-3.5 w-full animate-pulse rounded-full bg-slate-100" />
            <div className="mt-4 grid grid-cols-3 gap-2">
              <div className="aspect-square animate-pulse rounded-xl bg-slate-100" />
              <div className="aspect-square animate-pulse rounded-xl bg-slate-100" />
              <div className="aspect-square animate-pulse rounded-xl bg-slate-100" />
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5">
              <div className="flex gap-1.5">
                <div className="h-8 w-8 animate-pulse rounded-lg bg-slate-200" />
                <div className="h-8 w-8 animate-pulse rounded-lg bg-slate-100" />
              </div>
              <div className="h-4 w-16 animate-pulse rounded-full bg-slate-100" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ShopDetailSkeleton() {
  return (
    <div
      className="min-h-screen animate-pulse bg-slate-50"
      role="status"
      aria-label="Loading shop storefront"
    >
      <div className="h-16 border-b border-slate-200 bg-white" />
      <div className="h-52 w-full bg-slate-300 sm:h-64" />
      <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="-mt-16 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
            <div className="h-24 w-24 rounded-3xl border-4 border-white bg-slate-300" />
            <div className="flex-1 space-y-2.5">
              <div className="h-7 w-1/2 rounded-full bg-slate-200" />
              <div className="h-4 w-1/3 rounded-full bg-slate-100" />
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <div className="h-10 w-36 rounded-xl bg-slate-200" />
            <div className="h-10 w-24 rounded-xl bg-slate-100" />
            <div className="h-10 w-28 rounded-xl bg-slate-100" />
            <div className="h-10 w-24 rounded-xl bg-slate-100" />
          </div>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-3">
              <div className="aspect-[4/5] rounded-xl bg-slate-100" />
              <div className="mt-3 h-4 w-3/4 rounded-full bg-slate-200" />
              <div className="mt-2 h-4 w-1/3 rounded-full bg-slate-100" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
