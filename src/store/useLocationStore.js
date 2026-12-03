import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export const useLocationStore = create(
  persist(
    (set) => ({
      selectedLocation: null,
      locations: [],
      recentPincodes: [],
      isLocationModalOpen: false,
      hasHydrated: true,
      setHasHydrated: (state) => set({ hasHydrated: state }),

      setLocations: (locations) =>
        set((state) => {
          if (!Array.isArray(locations) || locations.length === 0) {
            return { locations: [] };
          }
          const matchedCurrent = state.selectedLocation
            ? locations.find((l) => l.pincode === state.selectedLocation.pincode)
            : null;
          return {
            locations,
            selectedLocation: matchedCurrent ?? locations[0],
          };
        }),

      setSelectedLocation: (location) =>
        set((state) => ({
          selectedLocation: location,
          recentPincodes: location?.pincode
            ? [
                location.pincode,
                ...state.recentPincodes.filter((p) => p !== location.pincode),
              ].slice(0, 4)
            : state.recentPincodes,
          isLocationModalOpen: false,
        })),

      openLocationModal: () => set({ isLocationModalOpen: true }),
      closeLocationModal: () => set({ isLocationModalOpen: false }),
    }),
    {
      name: "hyd-organic-location-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        selectedLocation: state.selectedLocation,
        recentPincodes: state.recentPincodes,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
