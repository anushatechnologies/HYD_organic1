import { supabase } from "@/lib/supabase";
import { useLocationStore } from "@/store/useLocationStore";
import { ServiceError } from "./apiClient";

function mapLocationRow(row) {
  return {
    pincode: row.pincode,
    area: row.area,
    zone: row.zone,
    deliveryEta: row.delivery_eta,
    serviceable: Boolean(row.serviceable),
    minOrderFreeDelivery: row.min_order_free_delivery,
    standardDeliveryFee: row.standard_delivery_fee ?? 0,
  };
}

function mapSlotRow(row) {
  return {
    id: row.id,
    dayLabel: row.day_label,
    dateLabel: row.date_label,
    timeRange: row.time_range,
    tag: row.tag,
    available: Boolean(row.available),
    fee: row.fee ?? 0,
  };
}

let locationsCache = null;
let slotsCache = null;

export const locationService = {
  async getServiceableLocations() {
    if (locationsCache) return locationsCache;
    if (!supabase) {
      throw new ServiceError("Supabase database is not configured.", 503, true);
    }
    const { data, error } = await supabase
      .from("serviceable_locations")
      .select("*")
      .order("pincode", { ascending: true });
    if (error) {
      throw new ServiceError(
        error.message || "Could not load serviceable locations from database.",
        500,
        true
      );
    }
    locationsCache = (data ?? []).map(mapLocationRow);
    useLocationStore.getState().setLocations(locationsCache);
    return locationsCache;
  },

  async checkPincode(rawPincode) {
    const pincode = rawPincode.trim();
    if (!/^\d{6}$/.test(pincode)) {
      throw new ServiceError("Please enter a valid 6-digit Hyderabad pincode.", 400, false);
    }

    const locations = await this.getServiceableLocations();
    const matched = locations.find((loc) => loc.pincode === pincode && loc.serviceable);

    if (matched) {
      return {
        serviceable: true,
        location: matched,
        message: `Delivering to ${matched.area} (${matched.pincode}) · ${matched.deliveryEta}`,
      };
    }

    return {
      serviceable: false,
      message: `Pincode ${pincode} is currently outside our active delivery route.`,
    };
  },

  async getDeliverySlots() {
    if (slotsCache) return slotsCache;
    if (!supabase) {
      throw new ServiceError("Supabase database is not configured.", 503, true);
    }
    const { data, error } = await supabase
      .from("delivery_slots")
      .select("*")
      .eq("available", true)
      .order("sort_order", { ascending: true });
    if (error) {
      throw new ServiceError(
        error.message || "Could not load delivery slots from database.",
        500,
        true
      );
    }
    slotsCache = (data ?? []).map(mapSlotRow);
    return slotsCache;
  },
};
