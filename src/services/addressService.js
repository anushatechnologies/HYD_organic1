import { SEED_ADDRESSES } from "@/data/seedOrders";
import { readStorage, simulateRequest, writeStorage } from "./apiClient";

const ADDRESSES_KEY = "hyd_organic_addresses_v1";

function loadAddresses() {
  const stored = readStorage(ADDRESSES_KEY, null);
  if (!stored || stored.length === 0) {
    writeStorage(ADDRESSES_KEY, SEED_ADDRESSES);
    return SEED_ADDRESSES;
  }
  return stored;
}

export const addressService = {
  async getAddresses() {
    return simulateRequest(() => loadAddresses(), { delayMs: 100 });
  },

  async saveAddress(input) {
    return simulateRequest(
      () => {
        const current = loadAddresses();
        const isEditing = Boolean(input.id);
        let updated;

        if (isEditing) {
          updated = current.map((addr) =>
            addr.id === input.id
              ? { ...addr, ...input, id: addr.id }
              : input.isDefault
              ? { ...addr, isDefault: false }
              : addr
          );
        } else {
          const newAddr = {
            ...input,
            id: `addr-${Date.now()}`,
            city: "Hyderabad",
          };
          updated = input.isDefault
            ? [newAddr, ...current.map((a) => ({ ...a, isDefault: false }))]
            : [...current, newAddr];
        }

        writeStorage(ADDRESSES_KEY, updated);
        return updated;
      },
      { delayMs: 140 }
    );
  },

  async setDefaultAddress(id) {
    return simulateRequest(
      () => {
        const updated = loadAddresses().map((addr) => ({
          ...addr,
          isDefault: addr.id === id,
        }));
        writeStorage(ADDRESSES_KEY, updated);
        return updated;
      },
      { delayMs: 100 }
    );
  },

  async deleteAddress(id) {
    return simulateRequest(
      () => {
        const remaining = loadAddresses().filter((addr) => addr.id !== id);
        if (remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
          remaining[0] = { ...remaining[0], isDefault: true };
        }
        writeStorage(ADDRESSES_KEY, remaining);
        return remaining;
      },
      { delayMs: 100 }
    );
  },
};

