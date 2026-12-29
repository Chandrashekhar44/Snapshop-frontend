import { useEffect } from "react";
import { create } from "zustand";
import axios from "@/lib/axios";
import { useAuthStore } from "@/store/authStore";
import type { ProfileUser } from "@/components/profile-settings/panels/personal-info";
import type { SellerShop } from "@/components/profile-settings/panels/shop-details";

type BuyerStats = { total: number; active: number };
type Update<T> = T | ((prev: T) => T);

type ProfileCache = {
  profile: ProfileUser | null;
  shop: SellerShop | null;
  buyerStats: BuyerStats | null;
  fetchedAt: number;
};

const EMPTY: ProfileCache = { profile: null, shop: null, buyerStats: null, fetchedAt: 0 };

const useProfileStore = create<ProfileCache>(() => EMPTY);

// Clear the cache on sign-out or when a different account signs in
useAuthStore.subscribe(({ user }) => {
  const { profile } = useProfileStore.getState();
  if (profile && profile.id !== user?.id) useProfileStore.setState(EMPTY);
});

const setUser = (value: Update<ProfileUser | null>) =>
  useProfileStore.setState((s) => ({
    profile: typeof value === "function" ? value(s.profile) : value,
  }));

const setShop = (value: Update<SellerShop | null>) =>
  useProfileStore.setState((s) => ({
    shop: typeof value === "function" ? value(s.shop) : value,
  }));

async function refresh() {
  const before = useProfileStore.getState();
  const options = { withCredentials: true, skipAuthRedirect: true };

  const res = await axios.get("/api/auth/me", { withCredentials: true });
  const me: ProfileUser = res.data.data;

  // If the person edited something while we were waiting, keep their edit
  if (useProfileStore.getState().profile === before.profile) {
    useProfileStore.setState({ profile: me });
    useAuthStore.getState().setUser({
      id: me.id,
      username: me.username,
      email: me.email,
      role: me.role,
      category: me.category!,
    });
  }

  if (me.role === "SELLER") {
    const shopRes = await axios.get("/api/products/shop/me", options);
    if (useProfileStore.getState().shop === before.shop) {
      useProfileStore.setState({ shop: shopRes.data?.data ?? null });
    }
  } else {
    const statsRes = await axios.get("/api/products/buyer-stats?limit=1", options);
    const c = statsRes.data?.counts;
    if (c) {
      useProfileStore.setState({
        buyerStats: {
          total: c.ALL ?? 0,
          active: (c.PENDING ?? 0) + (c.ACCEPTED ?? 0) + (c.PACKED ?? 0) + (c.SHIPPED ?? 0),
        },
      });
    }
  }

  useProfileStore.setState({ fetchedAt: Date.now() });
}

export function useProfile(onError: () => void) {
  const authUser = useAuthStore((s) => s.user);
  const { profile, shop, buyerStats } = useProfileStore();

  useEffect(() => {
    if (useProfileStore.getState().fetchedAt) return; // already loaded once
    refresh().catch((err) => {
      console.error("Failed to load profile:", err);
      onError();
    });
  }, [onError]);

  // Until the full profile arrives, show what the auth store already knows
  const user = profile ?? (authUser as unknown as ProfileUser | null);

  return { user, shop, buyerStats, setUser, setShop, loading: !user };
}