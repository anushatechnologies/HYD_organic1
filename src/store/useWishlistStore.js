import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export const useWishlistStore = create(
  persist(
    (set) => ({
      productIds: ["prod-gongura", "prod-a2-ghee"],
      hasHydrated: true,
      setHasHydrated: (state) => set({ hasHydrated: state }),

      toggleWishlist: (productId) =>
        set((state) => {
          const exists = state.productIds.includes(productId);
          return {
            productIds: exists
              ? state.productIds.filter((id) => id !== productId)
              : [productId, ...state.productIds],
          };
        }),

      removeFromWishlist: (productId) =>
        set((state) => ({
          productIds: state.productIds.filter((id) => id !== productId),
        })),

      clearWishlist: () => set({ productIds: [] }),
    }),
    {
      name: "hyd-organic-wishlist-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ productIds: state.productIds }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);

