"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { PRODUCTS } from "@/data/products";
import { FREE_DELIVERY_THRESHOLD, STANDARD_DELIVERY_FEE } from "@/data/locations";
import { CartItem, Product, ProductVariant, PromoCode, ServiceableLocation } from "@/types";

export interface DetailedCartItem {
  product: Product;
  variant: ProductVariant;
  quantity: number;
  lineTotal: number;
  lineMrpTotal: number;
}

export interface CartTotals {
  detailedItems: DetailedCartItem[];
  totalQuantity: number;
  subtotal: number;
  mrpTotal: number;
  itemSavings: number;
  promoDiscount: number;
  freeDeliveryThreshold: number;
  amountToFreeDelivery: number;
  deliveryFee: number;
  grandTotal: number;
}

export function computeCartTotals(
  items: CartItem[],
  location?: ServiceableLocation | null,
  appliedPromo?: PromoCode | null
): CartTotals {
  const detailedItems: DetailedCartItem[] = [];

  for (const item of items) {
    const product = PRODUCTS.find((p) => p.id === item.productId);
    if (!product) continue;
    const variant =
      product.variants.find((v) => v.id === item.variantId) ?? product.variants[0];
    if (!variant) continue;

    detailedItems.push({
      product,
      variant,
      quantity: item.quantity,
      lineTotal: variant.price * item.quantity,
      lineMrpTotal: variant.mrp * item.quantity,
    });
  }

  const totalQuantity = detailedItems.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = detailedItems.reduce((sum, i) => sum + i.lineTotal, 0);
  const mrpTotal = detailedItems.reduce((sum, i) => sum + i.lineMrpTotal, 0);
  const itemSavings = Math.max(0, mrpTotal - subtotal);

  let promoDiscount = 0;
  if (appliedPromo && subtotal >= appliedPromo.minOrder) {
    if (appliedPromo.discountType === "percent") {
      const raw = Math.round((subtotal * appliedPromo.value) / 100);
      promoDiscount = appliedPromo.maxDiscount
        ? Math.min(raw, appliedPromo.maxDiscount)
        : raw;
    } else {
      promoDiscount = appliedPromo.value;
    }
  }

  const freeDeliveryThreshold =
    location?.minOrderFreeDelivery ?? FREE_DELIVERY_THRESHOLD;
  const amountToFreeDelivery = Math.max(0, freeDeliveryThreshold - subtotal);
  const deliveryFee =
    subtotal === 0 || subtotal >= freeDeliveryThreshold ? 0 : STANDARD_DELIVERY_FEE;
  const grandTotal = Math.max(0, subtotal - promoDiscount + deliveryFee);

  return {
    detailedItems,
    totalQuantity,
    subtotal,
    mrpTotal,
    itemSavings,
    promoDiscount,
    freeDeliveryThreshold,
    amountToFreeDelivery,
    deliveryFee,
    grandTotal,
  };
}

interface CartState {
  items: CartItem[];
  isDrawerOpen: boolean;
  appliedPromo: PromoCode | null;
  hasHydrated: boolean;
  setHasHydrated: (state: boolean) => void;
  addItem: (productId: string, variantId: string, quantity?: number) => void;
  updateQuantity: (productId: string, variantId: string, quantity: number) => void;
  removeItem: (productId: string, variantId: string) => void;
  clearCart: () => void;
  openDrawer: () => void;
  closeDrawer: () => void;
  toggleDrawer: () => void;
  setPromoCode: (promo: PromoCode | null) => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      isDrawerOpen: false,
      appliedPromo: null,
      hasHydrated: false,
      setHasHydrated: (state) => set({ hasHydrated: state }),

      addItem: (productId, variantId, quantity = 1) =>
        set((state) => {
          const existing = state.items.find(
            (i) => i.productId === productId && i.variantId === variantId
          );
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.productId === productId && i.variantId === variantId
                  ? { ...i, quantity: Math.min(20, i.quantity + quantity) }
                  : i
              ),
            };
          }
          return {
            items: [...state.items, { productId, variantId, quantity }],
          };
        }),

      updateQuantity: (productId, variantId, quantity) =>
        set((state) => {
          if (quantity <= 0) {
            return {
              items: state.items.filter(
                (i) => !(i.productId === productId && i.variantId === variantId)
              ),
            };
          }
          return {
            items: state.items.map((i) =>
              i.productId === productId && i.variantId === variantId
                ? { ...i, quantity: Math.min(20, quantity) }
                : i
            ),
          };
        }),

      removeItem: (productId, variantId) =>
        set((state) => ({
          items: state.items.filter(
            (i) => !(i.productId === productId && i.variantId === variantId)
          ),
        })),

      clearCart: () => set({ items: [], appliedPromo: null }),
      openDrawer: () => set({ isDrawerOpen: true }),
      closeDrawer: () => set({ isDrawerOpen: false }),
      toggleDrawer: () => set((state) => ({ isDrawerOpen: !state.isDrawerOpen })),
      setPromoCode: (promo) => set({ appliedPromo: promo }),
    }),
    {
      name: "hyd-organic-cart-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        items: state.items,
        appliedPromo: state.appliedPromo,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);

