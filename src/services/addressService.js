import { SEED_ADDRESSES } from "@/data/seedOrders";
import { supabase } from "@/lib/supabase";
import { readStorage, simulateRequest, writeStorage } from "./apiClient";

const ADDRESSES_KEY = "hyd_organic_addresses_v1";

function loadLocalAddresses() {
  const stored = readStorage(ADDRESSES_KEY, null);
  if (!stored || stored.length === 0) {
    writeStorage(ADDRESSES_KEY, SEED_ADDRESSES);
    return SEED_ADDRESSES;
  }
  return stored;
}

function mapAddressRow(row) {
  return {
    id: row.id,
    label: row.label,
    recipientName: row.recipient_name,
    phone: row.phone,
    flatDoor: row.flat_door,
    streetColony: row.street_colony,
    landmark: row.landmark ?? undefined,
    area: row.area,
    city: row.city,
    pincode: row.pincode,
    isDefault: Boolean(row.is_default),
  };
}

async function getAuthedUser() {
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getUser();
    return data?.user ?? null;
  } catch {
    return null;
  }
}

export const addressService = {
  async getAddresses() {
    const user = await getAuthedUser();
    if (user && supabase) {
      const { data, error } = await supabase
        .from("addresses")
        .select("*")
        .eq("user_id", user.id)
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false });
      if (!error && Array.isArray(data)) {
        return data.map(mapAddressRow);
      }
    }
    return simulateRequest(() => loadLocalAddresses(), { delayMs: 80 });
  },

  async saveAddress(input) {
    const user = await getAuthedUser();
    if (user && supabase) {
      if (input.isDefault) {
        await supabase
          .from("addresses")
          .update({ is_default: false })
          .eq("user_id", user.id)
          .eq("is_default", true);
      }

      const payload = {
        user_id: user.id,
        label: input.label,
        recipient_name: input.recipientName,
        phone: input.phone,
        flat_door: input.flatDoor,
        street_colony: input.streetColony,
        landmark: input.landmark ?? null,
        area: input.area,
        city: "Hyderabad",
        pincode: input.pincode,
        is_default: Boolean(input.isDefault),
      };

      const isUuid = typeof input.id === "string" && /^[0-9a-f-]{36}$/i.test(input.id);
      if (isUuid) {
        const { error } = await supabase
          .from("addresses")
          .update(payload)
          .eq("id", input.id)
          .eq("user_id", user.id);
        if (!error) return this.getAddresses();
      } else {
        const { error } = await supabase.from("addresses").insert(payload);
        if (!error) return this.getAddresses();
      }
    }

    return simulateRequest(
      () => {
        const current = loadLocalAddresses();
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
      { delayMs: 100 }
    );
  },

  async setDefaultAddress(id) {
    const user = await getAuthedUser();
    if (user && supabase && /^[0-9a-f-]{36}$/i.test(id)) {
      await supabase
        .from("addresses")
        .update({ is_default: false })
        .eq("user_id", user.id);
      await supabase
        .from("addresses")
        .update({ is_default: true })
        .eq("id", id)
        .eq("user_id", user.id);
      return this.getAddresses();
    }

    return simulateRequest(
      () => {
        const updated = loadLocalAddresses().map((addr) => ({
          ...addr,
          isDefault: addr.id === id,
        }));
        writeStorage(ADDRESSES_KEY, updated);
        return updated;
      },
      { delayMs: 80 }
    );
  },

  async deleteAddress(id) {
    const user = await getAuthedUser();
    if (user && supabase && /^[0-9a-f-]{36}$/i.test(id)) {
      await supabase.from("addresses").delete().eq("id", id).eq("user_id", user.id);
      return this.getAddresses();
    }

    return simulateRequest(
      () => {
        const remaining = loadLocalAddresses().filter((addr) => addr.id !== id);
        if (remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
          remaining[0] = { ...remaining[0], isDefault: true };
        }
        writeStorage(ADDRESSES_KEY, remaining);
        return remaining;
      },
      { delayMs: 80 }
    );
  },
};
