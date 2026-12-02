"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { orderService } from "@/services";
import { computeCartTotals, useCartStore } from "@/store/useCartStore";
import { useLocationStore } from "@/store/useLocationStore";
import { formatINR } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function CartDrawer() {
  const {
    items,
    isDrawerOpen,
    appliedPromo,
    closeDrawer,
    updateQuantity,
    removeItem,
    setPromoCode,
  } = useCartStore();
  const selectedLocation = useLocationStore((s) => s.selectedLocation);

  const [promoInput, setPromoInput] = useState("");
  const [promoError, setPromoError] = useState<string | null>(null);
  const [promoLoading, setPromoLoading] = useState(false);

  const totals = computeCartTotals(items, selectedLocation, appliedPromo);
  const freeProgress = Math.min(
    100,
    Math.round((totals.subtotal / totals.freeDeliveryThreshold) * 100)
  );

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoInput.trim()) return;
    setPromoLoading(true);
    setPromoError(null);
    try {
      const valid = await orderService.validatePromoCode(promoInput, totals.subtotal);
      setPromoCode(valid);
      setPromoInput("");
    } catch (err) {
      setPromoError(err instanceof Error ? err.message : "Could not apply code.");
    } finally {
      setPromoLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeDrawer}
            className="fixed inset-0 z-50 bg-[#14291C]/45 backdrop-blur-[2px]"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            className="fixed bottom-0 right-0 top-0 z-50 flex w-full max-w-md flex-col border-l border-[#E4E1D2] bg-[#FAF9F2] shadow-2xl"
            aria-label="Shopping cart drawer"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#E4E1D2] bg-white px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E2EBD4] text-[#244D34]">
                  <ShoppingBag className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="font-serif text-lg font-semibold text-[#1B2A20]">
                    Your Harvest Basket
                  </h2>
                  <p className="text-xs text-[#5B6960]">
                    Delivering to {selectedLocation.area} ({selectedLocation.pincode})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close basket"
                className="rounded-full p-2 text-[#5B6960] hover:bg-[#E2EBD4] hover:text-[#244D34] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Free Delivery Progress */}
            {totals.detailedItems.length > 0 && (
              <div className="border-b border-[#E4E1D2] bg-[#EEF2E4]/70 px-5 py-3">
                <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-[#1E3E2A]">
                  <span className="inline-flex items-center gap-1.5">
                    <Truck className="h-3.5 w-3.5 text-[#244D34]" />
                    {totals.amountToFreeDelivery > 0
                      ? `Add ${formatINR(totals.amountToFreeDelivery)} more for free Hyderabad delivery`
                      : "You unlocked free Hyderabad morning/evening delivery"}
                  </span>
                  <span>{freeProgress}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#DCE4CE]">
                  <div
                    className="h-full rounded-full bg-[#244D34] transition-all duration-300"
                    style={{ width: `${freeProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4">
              {totals.detailedItems.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E2EBD4] text-[#244D34]">
                    <ShoppingBag className="h-8 w-8" />
                  </div>
                  <h3 className="font-serif text-xl font-semibold text-[#1B2A20]">
                    Your basket is empty
                  </h3>
                  <p className="mt-2 max-w-xs text-sm text-[#5B6960]">
                    Fill it with 5 AM harvested vegetables, leafy greens, cold-pressed oils, or millets.
                  </p>
                  <Button asChild onClick={closeDrawer} className="mt-6">
                    <Link href="/shop">Browse Today&apos;s Harvest</Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {totals.detailedItems.map(({ product, variant, quantity, lineTotal, lineMrpTotal }) => (
                    <div
                      key={`${product.id}-${variant.id}`}
                      className="flex gap-3 rounded-2xl border border-[#E4E1D2] bg-white p-3"
                    >
                      <Link
                        href={`/product/${product.slug}`}
                        onClick={closeDrawer}
                        className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#F4F2E8]"
                      >
                        <Image
                          src={product.images[0]}
                          alt={product.name}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      </Link>
                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <Link
                              href={`/product/${product.slug}`}
                              onClick={closeDrawer}
                              className="line-clamp-1 text-sm font-semibold text-[#1B2A20] hover:text-[#244D34]"
                            >
                              {product.name}
                            </Link>
                            <p className="text-xs text-[#5B6960]">{variant.weightLabel}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(product.id, variant.id)}
                            aria-label={`Remove ${product.name}`}
                            className="rounded-lg p-1 text-[#7B877E] hover:bg-[#FDF5F4] hover:text-[#B43C2E] transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="mt-2 flex items-center justify-between">
                          <div className="inline-flex h-8 items-center overflow-hidden rounded-lg border border-[#D4DEC6] bg-[#FAF9F2]">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(product.id, variant.id, quantity - 1)
                              }
                              aria-label="Decrease quantity"
                              className="flex h-full w-7 items-center justify-center text-[#244D34] hover:bg-[#E2EBD4] cursor-pointer"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="min-w-[1.5rem] text-center text-xs font-bold text-[#1B2A20]">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(product.id, variant.id, quantity + 1)
                              }
                              aria-label="Increase quantity"
                              className="flex h-full w-7 items-center justify-center text-[#244D34] hover:bg-[#E2EBD4] cursor-pointer"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>

                          <div className="text-right">
                            <p className="text-sm font-bold text-[#1B2A20]">
                              {formatINR(lineTotal)}
                            </p>
                            {lineMrpTotal > lineTotal && (
                              <p className="text-[11px] text-[#7B877E] line-through">
                                {formatINR(lineMrpTotal)}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Promo Code Box */}
                  <div className="rounded-2xl border border-[#E4E1D2] bg-white p-3.5">
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#1B2A20]">
                        <Tag className="h-3.5 w-3.5 text-[#244D34]" />
                        Promo Code
                      </span>
                      <span className="text-[#5B6960]">Try HYDFRESH10</span>
                    </div>

                    {appliedPromo ? (
                      <div className="flex items-center justify-between rounded-xl bg-[#E2EBD4]/70 px-3 py-2 text-xs text-[#1E3E2A]">
                        <div>
                          <span className="font-bold">{appliedPromo.code}</span>{" "}
                          <span>applied</span>
                          {totals.promoDiscount === 0 && (
                            <span className="ml-1 text-[#7D4918]">
                              (min {formatINR(appliedPromo.minOrder)})
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setPromoCode(null)}
                          className="font-semibold text-[#244D34] underline cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={handleApplyPromo} className="flex gap-2">
                        <Input
                          value={promoInput}
                          onChange={(e) => {
                            setPromoInput(e.target.value.toUpperCase());
                            setPromoError(null);
                          }}
                          placeholder="Enter code"
                          className="h-9 text-xs uppercase"
                        />
                        <Button
                          type="submit"
                          size="sm"
                          variant="secondary"
                          disabled={promoLoading || !promoInput.trim()}
                          className="h-9"
                        >
                          {promoLoading ? "..." : "Apply"}
                        </Button>
                      </form>
                    )}
                    {promoError && (
                      <p className="mt-1.5 text-xs text-[#B43C2E]">{promoError}</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Footer Summary */}
            {totals.detailedItems.length > 0 && (
              <div className="border-t border-[#E4E1D2] bg-white px-5 py-4">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#5B6960]">
                    <span>Items Subtotal ({totals.totalQuantity})</span>
                    <span>{formatINR(totals.subtotal)}</span>
                  </div>
                  {totals.itemSavings > 0 && (
                    <div className="flex justify-between text-xs font-medium text-[#244D34]">
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="h-3 w-3" /> Farm Direct Savings
                      </span>
                      <span>−{formatINR(totals.itemSavings)}</span>
                    </div>
                  )}
                  {totals.promoDiscount > 0 && (
                    <div className="flex justify-between text-xs font-medium text-[#244D34]">
                      <span>Promo ({appliedPromo?.code})</span>
                      <span>−{formatINR(totals.promoDiscount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#5B6960]">
                    <span>Delivery Fee</span>
                    <span className={totals.deliveryFee === 0 ? "font-semibold text-[#244D34]" : ""}>
                      {totals.deliveryFee === 0 ? "FREE" : formatINR(totals.deliveryFee)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#EFECE0] pt-2 text-base font-bold text-[#1B2A20]">
                    <span>To Pay</span>
                    <span>{formatINR(totals.grandTotal)}</span>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-5 gap-2">
                  <Button
                    asChild
                    variant="outline"
                    onClick={closeDrawer}
                    className="col-span-2"
                  >
                    <Link href="/cart">View Cart</Link>
                  </Button>
                  <Button asChild onClick={closeDrawer} className="col-span-3 gap-2">
                    <Link href="/checkout">
                      Checkout
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

