export interface Category {
  id: string;
  slug: string;
  name: string;
  localSubtitle: string;
  description: string;
  image: string;
  accentColor: string;
  featured?: boolean;
}

export interface ProductVariant {
  id: string;
  weightLabel: string;
  price: number;
  mrp: number;
  inStock: boolean;
  sku: string;
}

export interface NutritionRow {
  nutrient: string;
  per100g: string;
}

export interface ProductSourcing {
  farmName: string;
  region: string;
  distanceFromHydKm: number;
  harvestWindow: string;
  practiceNote: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  localName?: string;
  categorySlug: string;
  shortDescription: string;
  description: string;
  images: string[];
  variants: ProductVariant[];
  defaultVariantId: string;
  tags: string[];
  ingredients: string[];
  nutrition: NutritionRow[];
  sourcing: ProductSourcing;
  storageTips: string;
  isFeatured?: boolean;
  isBestseller?: boolean;
  isSeasonal?: boolean;
  harvestedToday?: boolean;
}

export interface ServiceableLocation {
  pincode: string;
  area: string;
  zone: string;
  deliveryEta: string;
  serviceable: boolean;
  minOrderFreeDelivery: number;
}

export type AddressLabel = "Home" | "Work" | "Other";

export interface Address {
  id: string;
  label: AddressLabel;
  recipientName: string;
  phone: string;
  flatDoor: string;
  streetColony: string;
  landmark?: string;
  area: string;
  city: "Hyderabad";
  pincode: string;
  isDefault: boolean;
}

export interface DeliverySlot {
  id: string;
  dayLabel: "Today" | "Tomorrow";
  dateLabel: string;
  timeRange: string;
  tag: "Early Morning" | "Mid-Day" | "Evening";
  available: boolean;
  fee: number;
}

export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
}

export interface PromoCode {
  code: string;
  description: string;
  discountType: "percent" | "flat";
  value: number;
  minOrder: number;
  maxDiscount?: number;
}

export type SubscriptionFrequency = "weekly" | "biweekly";

export interface SubscriptionPlan {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  weightEstimate: string;
  serves: string;
  weeklyPrice: number;
  biweeklyPrice: number;
  mrp: number;
  image: string;
  includedHighlights: string[];
  sampleBasket: string[];
  exclusionOptions: string[];
  badge?: string;
}

export interface ActiveSubscription {
  id: string;
  planId: string;
  planName: string;
  frequency: SubscriptionFrequency;
  deliveryDay: string;
  deliverySlotLabel: string;
  excludedItems: string[];
  addressLabel: string;
  pincode: string;
  status: "active" | "paused";
  nextDeliveryDate: string;
  pricePerDelivery: number;
  createdAt: string;
}

export type OrderStatus =
  | "confirmed"
  | "harvesting"
  | "packed"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export interface OrderTimelineStep {
  status: Exclude<OrderStatus, "cancelled">;
  title: string;
  description: string;
  timestamp?: string;
  completed: boolean;
}

export interface OrderItemSnapshot {
  productId: string;
  slug: string;
  name: string;
  image: string;
  weightLabel: string;
  quantity: number;
  unitPrice: number;
  mrp: number;
}

export type PaymentMethod = "upi" | "card" | "cod";

export interface Order {
  id: string;
  orderNumber: string;
  createdAt: string;
  status: OrderStatus;
  items: OrderItemSnapshot[];
  subtotal: number;
  itemSavings: number;
  promoDiscount: number;
  promoCode?: string;
  deliveryFee: number;
  total: number;
  address: Address;
  deliverySlot: DeliverySlot;
  paymentMethod: PaymentMethod;
  riderName?: string;
  riderPhone?: string;
  timeline: OrderTimelineStep[];
}

export interface ApiResponse<T> {
  data: T;
  timestamp: string;
}

