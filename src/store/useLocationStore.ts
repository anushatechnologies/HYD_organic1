"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULT_LOCATION } from "@/data/locations";
import { ServiceableLocation } from "@/types";

interface LocationState {
  selectedLocation: ServiceableLocation;
  recentPincodes: string[];
  isLocationModalOpen: boolean;
  hasHydrated: boolean;
  setHasHydrated: (state: boolean) => void;
  setSelectedLocation: (location: ServiceableLocation) => void;
  openLocationModal: () => void;
  closeLocationModal: () => void;
}

export const useLocationStore = create<LocationState>()(
  persist(
    (set) => ({
      selectedLocation: DEFAULT_LOCATION,
      recentPincodes: ["500033", "500032", "500034"],
      isLocationModalOpen: false,
      hasHydrated: false,
      setHasHydrated: (state) => set({ hasHydrated: state }),

      setSelectedLocation: (location) =>
        set((state) => ({
          selectedLocation: location,
          recentPincodes: [
            location.pincode,
            ...state.recentPincodes.filter((p) => p !== location.pincode),
          ].slice(0, 4),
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

