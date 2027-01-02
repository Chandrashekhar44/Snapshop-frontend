import { create } from "zustand";
import axios from "@/lib/axios";

interface CartState {
  itemCount: number;
  setItemCount: (count: number) => void;
  fetchCartCount: () => Promise<void>;
}

export const useCartStore = create<CartState>((set) => ({
  itemCount: 0,

  setItemCount: (itemCount) => set({ itemCount }),

  fetchCartCount: async () => {
    try {
      const res = await axios.get("/api/products/cart", {
        withCredentials: true,
        skipAuthRedirect: true,
      });
      const count = res.data?.data?.itemCount ?? 0;
      set({ itemCount: count });
    } catch {
      set({ itemCount: 0 });
    }
  },
}));
