import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export const useSearchStore = create(
  persist(
    (set) => ({
      recentSearches: ["Gongura", "A2 Ghee", "Korralu Millet", "Desi Tomatoes"],
      addRecentSearch: (term) =>
        set((state) => {
          const clean = term.trim();
          if (!clean) return state;
          return {
            recentSearches: [
              clean,
              ...state.recentSearches.filter(
                (t) => t.toLowerCase() !== clean.toLowerCase()
              ),
            ].slice(0, 6),
          };
        }),
      clearRecentSearches: () => set({ recentSearches: [] }),
    }),
    {
      name: "hyd-organic-search-v1",
      storage: createJSONStorage(() => localStorage),
    }
  )
);

