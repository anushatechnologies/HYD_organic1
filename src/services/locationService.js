import { DELIVERY_SLOTS, HYDERABAD_LOCATIONS } from "@/data/locations";
import { supabase } from "@/lib/supabase";
import { ServiceError } from "./apiClient";

function mapLocationRow(row) {
  return {
    pincode: row.pincode,
    area: row.area,
    zone: row.zone,
    deliveryEta: row.delivery_eta,
    serviceable: Boolean(row.serviceable),
    minOrderFreeDelivery: row.min_order_free_delivery,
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
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from("serviceable_locations")
          .select("*")
          .order("pincode", { ascending: true });
        if (!error && Array.isArray(data) && data.length > 0) {
          locationsCache = data.map(mapLocationRow);
          return locationsCache;
        }
      } catch {
        // Fallback to local locations
      }
    }
    locationsCache = HYDERABAD_LOCATIONS;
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

    if (pincode.startsWith("500") || pincode.startsWith("501") || pincode.startsWith("502")) {
      return {
        serviceable: false,
        message: `Pincode ${pincode} is currently outside our chilled van route. We're expanding across Greater Hyderabad soon.`,
      };
    }

    return {
      serviceable: false,
      message: `Hyd Organic currently delivers exclusively within Hyderabad & Secunderabad (500xxx pincodes).`,
    };
  },

  async getDeliverySlots() {
    if (slotsCache) return slotsCache;
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from("delivery_slots")
          .select("*")
          .eq("available", true)
          .order("sort_order", { ascending: true });
        if (!error && Array.isArray(data) && data.length > 0) {
          slotsCache = data.map(mapSlotRow);
          return slotsCache;
        }
      } catch {
        // Fallback to local delivery slots
      }
    }
    slotsCache = DELIVERY_SLOTS;
    return slotsCache;
  },
};
