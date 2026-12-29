import { useEffect } from "react";
import { create } from "zustand";
import axios from "@/lib/axios";
import { useAuthStore } from "@/store/authStore";

export type OrderStatus =
  | "PENDING"
  | "ACCEPTED"
  | "PACKED"
  | "SHIPPED"
  | "COMPLETED"
  | "CANCELLED";

export type Order = {
  id: number;
  name: string;
  status: OrderStatus;
  price?: number | null;
  quantity: number;
  createdAt: string;
  Seller?: { id?: number; shopName?: string } | null;
  Buyer?: { User?: { username?: string } } | null;
};

export type SellerStats = {
  totalRevenue: number;
  activeListings: number;
  newOrders: number;
  completedOrders: number;
  activeOrders?: Order[];
};

type Counts = Partial<Record<"ALL" | OrderStatus, number>>;

type DashboardState = {
  // buyer
  lists: Record<string, Order[]>;
  counts: Counts | null;
  active: Order[] | null;
  listFailed: boolean;
  activeFailed: boolean;
  // seller
  stats: SellerStats | null;
  pending: Order[] | null;
  history: Order[] | null;
  statsFailed: boolean;
  historyFailed: boolean;
};

type FailedKey = "listFailed" | "activeFailed" | "statsFailed" | "historyFailed";
type Patch = Partial<DashboardState> | ((s: DashboardState) => Partial<DashboardState>);

const REFRESH_MS = 60000;
const IN_PROGRESS = ["SHIPPED", "PACKED", "ACCEPTED", "PENDING"]; // most advanced first
const config = { withCredentials: true };

const EMPTY: DashboardState = {
  lists: {},
  counts: null,
  active: null,
  listFailed: false,
  activeFailed: false,
  stats: null,
  pending: null,
  history: null,
  statsFailed: false,
  historyFailed: false,
};

export const useDashboardStore = create<DashboardState>(() => EMPTY);
const set = useDashboardStore.setState;

// Bumped on sign-out and on local edits, so older responses are ignored
let version = 0;

useAuthStore.subscribe((state, prev) => {
  if (prev.user && prev.user.id !== state.user?.id) {
    version++;
    set(EMPTY);
  }
});

async function load<T>(request: () => Promise<T>, onData: (data: T) => Patch, failedKey: FailedKey) {
  const started = version;
  set({ [failedKey]: false } as Partial<DashboardState>);
  try {
    const data = await request();
    if (started === version) set(onData(data));
  } catch (error) {
    console.error(error);
    if (started === version) set({ [failedKey]: true } as Partial<DashboardState>);
  }
}

const buyerOrders = (status: string, limit: number) =>
  axios.get("/api/products/buyer-stats", {
    ...config,
    params: { limit, ...(status !== "ALL" && { status }) },
  });

export const loadBuyerList = (tab: string) =>
  load(
    () => buyerOrders(tab, 5),
    (res) => (s) => ({
      lists: { ...s.lists, [tab]: res.data.orders },
      counts: res.data.counts,
    }),
    "listFailed"
  );

export const loadBuyerActive = () =>
  load(
    () => Promise.all(IN_PROGRESS.map((status) => buyerOrders(status, 20))),
    (results) => ({ active: results.flatMap((res) => res.data.orders as Order[]) }),
    "activeFailed"
  );

export const loadSellerStats = () =>
  load(
    () => axios.get("/api/products/stats", config),
    (res) => ({ stats: res.data, pending: res.data.activeOrders ?? [] }),
    "statsFailed"
  );

export const loadSellerHistory = () =>
  load(
    () => axios.get("/api/products/completedOrders", config),
    (res) => ({ history: res.data }),
    "historyFailed"
  );

// Show a seller's own status change at once
export function applyOrderStatus(order: Order, status: OrderStatus) {
  version++;
  const finished = status === "COMPLETED" || status === "CANCELLED";
  set((s) => ({
    pending: finished
      ? (s.pending ?? []).filter((o) => o.id !== order.id)
      : (s.pending ?? []).map((o) => (o.id === order.id ? { ...o, status } : o)),
    history:
      finished && s.history
        ? [{ ...order, status }, ...s.history.filter((o) => o.id !== order.id)]
        : s.history,
  }));
}

// Runs when the dashboard opens, when the person returns to the tab, and every minute
export function useAutoRefresh(refresh: () => void) {
  useEffect(() => {
    refresh();
    const run = () => {
      if (document.visibilityState === "visible") refresh();
    };
    const timer = setInterval(run, REFRESH_MS);
    document.addEventListener("visibilitychange", run);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", run);
    };
  }, [refresh]);
}