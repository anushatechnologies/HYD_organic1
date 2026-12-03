import { supabase } from "@/lib/supabase";
import { ServiceError } from "./apiClient";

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
  const { data } = await supabase.auth.getUser();
  return data?.user ?? null;
}

export const addressService = {
  async getAddresses() {
    if (!supabase) {
      throw new ServiceError("Supabase database is not configured.", 503, true);
    }
    const user = await getAuthedUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from("addresses")
      .select("*")
      .eq("user_id", user.id)
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      throw new ServiceError(error.message || "Could not load saved addresses.", 500, true);
    }
    return (data ?? []).map(mapAddressRow);
  },

  async saveAddress(input) {
    if (!supabase) {
      throw new ServiceError("Supabase database is not configured.", 503, true);
    }
    const user = await getAuthedUser();
    if (!user) {
      throw new ServiceError("Please sign in to save a delivery address.", 401, false);
    }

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
      city: input.city || "Hyderabad",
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
      if (error) throw new ServiceError(error.message, 400, false);
    } else {
      const { error } = await supabase.from("addresses").insert(payload);
      if (error) throw new ServiceError(error.message, 400, false);
    }

    return this.getAddresses();
  },

  async setDefaultAddress(id) {
    if (!supabase) {
      throw new ServiceError("Supabase database is not configured.", 503, true);
    }
    const user = await getAuthedUser();
    if (!user) {
      throw new ServiceError("Please sign in to update addresses.", 401, false);
    }

    await supabase.from("addresses").update({ is_default: false }).eq("user_id", user.id);
    const { error } = await supabase
      .from("addresses")
      .update({ is_default: true })
      .eq("id", id)
      .eq("user_id", user.id);
    if (error) throw new ServiceError(error.message, 400, false);

    return this.getAddresses();
  },

  async deleteAddress(id) {
    if (!supabase) {
      throw new ServiceError("Supabase database is not configured.", 503, true);
    }
    const user = await getAuthedUser();
    if (!user) {
      throw new ServiceError("Please sign in to remove addresses.", 401, false);
    }

    const { error } = await supabase
      .from("addresses")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);
    if (error) throw new ServiceError(error.message, 400, false);

    return this.getAddresses();
  },
};
