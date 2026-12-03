import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  Truck,
} from "lucide-react";
import { orderService } from "@/services";
import { computeCartTotals, useCartStore } from "@/store/useCartStore";
import { useLocationStore } from "@/store/useLocationStore";
import { formatINR } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/common/StateFeedback";

export default function CartPage() {
  const {
    items,
    catalogProducts,
    appliedPromo,
    updateQuantity,
    removeItem,
    clearCart,
    setPromoCode,
  } = useCartStore();
  const selectedLocation = useLocationStore((s) => s.selectedLocation);
  const openLocationModal = useLocationStore((s) => s.openLocationModal);

  const [promoInput, setPromoInput] = useState("");
  const [promoError, setPromoError] = useState(null);
  const [promoLoading, setPromoLoading] = useState(false);

  const totals = computeCartTotals(items, selectedLocation, appliedPromo, catalogProducts);

  const handleApplyPromo = async (e) => {
    e.preventDefault();
    if (!promoInput.trim()) return;
    setPromoLoading(true);
    setPromoError(null);
    try {
      const promo = await orderService.validatePromoCode(promoInput, totals.subtotal);
      setPromoCode(promo);
      setPromoInput("");
    } catch (err) {
      setPromoError(err instanceof Error ? err.message : "Invalid promo code.");
    } finally {
      setPromoLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E1D2] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#244D34]">
            {selectedLocation
              ? `Delivering to ${selectedLocation.area} (${selectedLocation.pincode})`
              : "Select your Hyderabad delivery area"}
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-[#1B2A20]">
            Your Harvest Basket
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={openLocationModal}
            className="text-xs font-semibold text-[#244D34] underline cursor-pointer"
          >
            Change Pincode
          </button>
          {totals.detailedItems.length > 0 && (
            <Button variant="ghost" size="sm" onClick={clearCart} className="text-[#5B6960]">
              Clear Basket
            </Button>
          )}
        </div>
      </div>

      {totals.detailedItems.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={<ShoppingBag className="h-7 w-7" />}
            title="Your harvest basket is empty"
            description="Add fresh vegetables, leafy greens, cold-pressed oils, or millets to schedule your Hyderabad delivery."
            actionLabel="Browse Today's Harvest"
            actionHref="/shop"
          />
        </div>
      ) : (
        <div className="mt-7 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="min-w-0 space-y-4 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#C9D8B6] bg-[#EEF2E4] px-4 py-3 text-sm text-[#1E3E2A]">
              <span className="inline-flex items-center gap-2 font-medium">
                <Truck className="h-4 w-4 shrink-0 text-[#244D34]" />
                <span>
                  {totals.amountToFreeDelivery > 0
                    ? `Add ${formatINR(totals.amountToFreeDelivery)} more to get FREE delivery${selectedLocation?.area ? ` in ${selectedLocation.area}` : ""}.`
                    : `Free Hyderabad delivery unlocked${selectedLocation?.area ? ` for ${selectedLocation.area}` : ""}!`}
                </span>
              </span>
              <Link to="/shop" className="shrink-0 text-xs font-semibold text-[#244D34] underline">
                Add items
              </Link>
            </div>

            {totals.detailedItems.map(({ product, variant, quantity, lineTotal, lineMrpTotal }) => (
              <div
                key={`${product.id}-${variant.id}`}
                className="flex flex-col gap-4 rounded-2xl border border-[#E4E1D2] bg-white p-4 sm:flex-row sm:items-center"
              >
                <Link
                  to={`/product/${product.slug}`}
                  className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[#F4F2E8]"
                >
                  <img
                    src={product.images?.[0] || "/images/cat-vegetables.jpg"}
                    alt={product.name}
                    className="h-full w-full object-cover"
                  />
                </Link>

                <div className="flex-1 min-w-0">
                  <Link
                    to={`/product/${product.slug}`}
                    className="font-serif text-lg font-semibold text-[#1B2A20] hover:text-[#244D34]"
                  >
                    {product.name}
                  </Link>
                  <p className="text-xs text-[#5B6960]">
                    {variant.weightLabel}
                    {product.sourcing?.region ? ` · ${product.sourcing.region}` : ""}
                  </p>
                  <div className="mt-1.5 flex items-baseline gap-2">
                    <span className="text-sm font-semibold text-[#244D34]">
                      {formatINR(variant.price)} each
                    </span>
                    {variant.mrp > variant.price && (
                      <span className="text-xs text-[#7B877E] line-through">
                        {formatINR(variant.mrp)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="inline-flex h-10 items-center overflow-hidden rounded-xl border border-[#244D34]/40 bg-[#FAF9F2]">
                    <button
                      type="button"
                      onClick={() => updateQuantity(product.id, variant.id, quantity - 1)}
                      aria-label="Decrease quantity"
                      className="flex h-full w-9 items-center justify-center text-[#244D34] hover:bg-[#E2EBD4] cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-[2rem] text-center text-sm font-bold text-[#1B2A20]">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(product.id, variant.id, quantity + 1)}
                      aria-label="Increase quantity"
                      className="flex h-full w-9 items-center justify-center text-[#244D34] hover:bg-[#E2EBD4] cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="min-w-[4.5rem] text-right">
                    <p className="text-base font-bold text-[#1B2A20]">
                      {formatINR(lineTotal)}
                    </p>
                    {lineMrpTotal > lineTotal && (
                      <p className="text-xs text-[#7B877E] line-through">
                        {formatINR(lineMrpTotal)}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItem(product.id, variant.id)}
                    aria-label={`Remove ${product.name}`}
                    className="rounded-lg p-2 text-[#7B877E] hover:bg-[#FDF5F4] hover:text-[#B43C2E] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="min-w-0 lg:col-span-4">
            <div className="space-y-4 rounded-3xl border border-[#E4E1D2] bg-white p-5 sm:p-6 lg:sticky lg:top-32">
              <h2 className="font-serif text-xl font-semibold text-[#1B2A20]">
                Bill Summary
              </h2>

              <div className="rounded-2xl bg-[#FAF9F2] p-3.5">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-1 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#1B2A20]">
                    <Tag className="h-3.5 w-3.5 text-[#244D34]" />
                    Promo Code
                  </span>
                  <span className="text-[#5B6960]">HYDFRESH10 / DECCAN75</span>
                </div>
                {appliedPromo ? (
                  <div className="flex items-center justify-between rounded-xl bg-[#E2EBD4] px-3 py-2 text-xs text-[#1E3E2A]">
                    <span className="font-semibold">{appliedPromo.code} applied</span>
                    <button
                      type="button"
                      onClick={() => setPromoCode(null)}
                      className="font-semibold underline cursor-pointer"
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
                      placeholder="Enter promo code"
                      className="h-9 text-xs uppercase"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      variant="secondary"
                      disabled={promoLoading || !promoInput.trim()}
                      className="h-9"
                    >
                      Apply
                    </Button>
                  </form>
                )}
                {promoError && (
                  <p className="mt-1.5 text-xs text-[#B43C2E]">{promoError}</p>
                )}
              </div>

              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between text-[#5B6960]">
                  <span>Items Total ({totals.totalQuantity})</span>
                  <span>{formatINR(totals.subtotal)}</span>
                </div>
                {totals.itemSavings > 0 && (
                  <div className="flex justify-between text-xs font-medium text-[#244D34]">
                    <span className="inline-flex items-center gap-1">
                      <Sparkles className="h-3.5 w-3.5" /> Farm Savings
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
                <div className="flex justify-between border-t border-[#EFECE0] pt-3 text-lg font-bold text-[#1B2A20]">
                  <span>Grand Total</span>
                  <span>{formatINR(totals.grandTotal)}</span>
                </div>
              </div>

              <Button asChild size="lg" className="w-full gap-2">
                <Link to="/checkout">
                  Proceed to Checkout
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

