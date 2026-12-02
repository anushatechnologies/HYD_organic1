import { DELIVERY_SLOTS, HYDERABAD_LOCATIONS } from "@/data/locations";
import { DeliverySlot, ServiceableLocation } from "@/types";
import { ServiceError, simulateRequest } from "./apiClient";

export interface PincodeCheckResult {
  serviceable: boolean;
  location?: ServiceableLocation;
  message: string;
}

export const locationService = {
  async getServiceableLocations(): Promise<ServiceableLocation[]> {
    return simulateRequest(() => HYDERABAD_LOCATIONS, { delayMs: 100 });
  },

  async checkPincode(rawPincode: string): Promise<PincodeCheckResult> {
    const pincode = rawPincode.trim();
    return simulateRequest(
      () => {
        if (!/^\d{6}$/.test(pincode)) {
          throw new ServiceError("Please enter a valid 6-digit Hyderabad pincode.", 400, false);
        }

        const matched = HYDERABAD_LOCATIONS.find((loc) => loc.pincode === pincode);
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
      { delayMs: 180 }
    );
  },

  async getDeliverySlots(): Promise<DeliverySlot[]> {
    return simulateRequest(() => DELIVERY_SLOTS, { delayMs: 110 });
  },
};

