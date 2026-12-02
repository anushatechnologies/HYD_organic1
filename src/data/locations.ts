import { DeliverySlot, PromoCode, ServiceableLocation } from "@/types";

export const HYDERABAD_LOCATIONS: ServiceableLocation[] = [
  {
    pincode: "500033",
    area: "Jubilee Hills",
    zone: "West Hyderabad",
    deliveryEta: "Next morning 6–9 AM · Same-day evening",
    serviceable: true,
    minOrderFreeDelivery: 499,
  },
  {
    pincode: "500034",
    area: "Banjara Hills",
    zone: "Central Hyderabad",
    deliveryEta: "Next morning 6–9 AM · Same-day evening",
    serviceable: true,
    minOrderFreeDelivery: 499,
  },
  {
    pincode: "500032",
    area: "Gachibowli & Financial District",
    zone: "IT Corridor",
    deliveryEta: "Next morning 6–9 AM · Same-day evening",
    serviceable: true,
    minOrderFreeDelivery: 499,
  },
  {
    pincode: "500084",
    area: "Kondapur",
    zone: "West Hyderabad",
    deliveryEta: "Next morning 6–9 AM · Same-day evening",
    serviceable: true,
    minOrderFreeDelivery: 499,
  },
  {
    pincode: "500081",
    area: "Madhapur & HITEC City",
    zone: "IT Corridor",
    deliveryEta: "Next morning 6–9 AM · Same-day evening",
    serviceable: true,
    minOrderFreeDelivery: 499,
  },
  {
    pincode: "500075",
    area: "Kokapet & Narsingi",
    zone: "West Hyderabad",
    deliveryEta: "Next morning 6–9 AM",
    serviceable: true,
    minOrderFreeDelivery: 499,
  },
  {
    pincode: "500003",
    area: "Secunderabad",
    zone: "North Hyderabad",
    deliveryEta: "Next morning 6–9 AM · Mid-day slots",
    serviceable: true,
    minOrderFreeDelivery: 499,
  },
  {
    pincode: "500016",
    area: "Begumpet",
    zone: "Central Hyderabad",
    deliveryEta: "Next morning 6–9 AM · Mid-day slots",
    serviceable: true,
    minOrderFreeDelivery: 499,
  },
  {
    pincode: "500072",
    area: "Kukatpally (KPHB)",
    zone: "North-West Hyderabad",
    deliveryEta: "Next morning 6–9 AM",
    serviceable: true,
    minOrderFreeDelivery: 499,
  },
  {
    pincode: "500049",
    area: "Miyapur",
    zone: "North-West Hyderabad",
    deliveryEta: "Next morning 6–9 AM",
    serviceable: true,
    minOrderFreeDelivery: 499,
  },
  {
    pincode: "500082",
    area: "Somajiguda & Panjagutta",
    zone: "Central Hyderabad",
    deliveryEta: "Next morning 6–9 AM · Same-day evening",
    serviceable: true,
    minOrderFreeDelivery: 499,
  },
  {
    pincode: "500060",
    area: "Dilsukhnagar & LB Nagar",
    zone: "East Hyderabad",
    deliveryEta: "Next morning 6–9 AM",
    serviceable: true,
    minOrderFreeDelivery: 599,
  },
];

export const DEFAULT_LOCATION = HYDERABAD_LOCATIONS[0];

export const DELIVERY_SLOTS: DeliverySlot[] = [
  {
    id: "slot-today-eve",
    dayLabel: "Today",
    dateLabel: "Same-day dispatch",
    timeRange: "5:00 PM – 8:00 PM",
    tag: "Evening",
    available: true,
    fee: 0,
  },
  {
    id: "slot-tmw-morn",
    dayLabel: "Tomorrow",
    dateLabel: "Fresh dawn harvest",
    timeRange: "6:00 AM – 9:00 AM",
    tag: "Early Morning",
    available: true,
    fee: 0,
  },
  {
    id: "slot-tmw-mid",
    dayLabel: "Tomorrow",
    dateLabel: "Mid-day kitchen drop",
    timeRange: "11:00 AM – 2:00 PM",
    tag: "Mid-Day",
    available: true,
    fee: 0,
  },
  {
    id: "slot-tmw-eve",
    dayLabel: "Tomorrow",
    dateLabel: "Evening return slot",
    timeRange: "5:00 PM – 8:00 PM",
    tag: "Evening",
    available: true,
    fee: 0,
  },
];

export const PROMO_CODES: PromoCode[] = [
  {
    code: "HYDFRESH10",
    description: "10% off on orders above ₹599",
    discountType: "percent",
    value: 10,
    minOrder: 599,
    maxDiscount: 150,
  },
  {
    code: "DECCAN75",
    description: "Flat ₹75 off on orders above ₹799",
    discountType: "flat",
    value: 75,
    minOrder: 799,
  },
];

export const FREE_DELIVERY_THRESHOLD = 499;
export const STANDARD_DELIVERY_FEE = 39;

