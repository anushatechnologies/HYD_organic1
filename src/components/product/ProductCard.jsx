import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Heart, Minus, Plus, Sprout } from "lucide-react";
import { calculateDiscountPercent, formatINR } from "@/lib/utils";
import { useCartStore } from "@/store/useCartStore";
import { useWishlistStore } from "@/store/useWishlistStore";

export function ProductCard({ product }) {
  const [selectedVariantId, setSelectedVariantId] = useState(
    product.defaultVariantId || product.variants[0]?.id
  );

  const items = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);

  const wishlistedIds = useWishlistStore((s) => s.productIds);
  const toggleWishlist = useWishlistStore((s) => s.toggleWishlist);

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];

  const cartItem = items.find(
    (i) => i.productId === product.id && i.variantId === activeVariant?.id
  );
  const quantity = cartItem?.quantity ?? 0;
  const discount = activeVariant
    ? calculateDiscountPercent(activeVariant.mrp, activeVariant.price)
    : 0;
  const isWishlisted = wishlistedIds.includes(product.id);
  const regionLabel = (
    product.sourcing?.region ||
    product.sourcing?.farmRegion ||
    "Telangana Farms"
  ).split(",")[0];

  if (!activeVariant) return null;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="group flex min-w-0 flex-col justify-between rounded-2xl border border-[#E4E1D2] bg-white p-2.5 transition-all duration-200 hover:border-[#244D34]/35 hover:shadow-[0_10px_28px_-12px_rgba(36,77,52,0.18)] sm:p-3.5"
    >
      <div>
        <div className="relative aspect-square overflow-hidden rounded-xl bg-[#F4F2E8]">
          <Link to={`/product/${product.slug}`} className="block h-full w-full">
            <img
              src={product.images?.[0] || "/images/cat-vegetables.jpg"}
              alt={product.name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            />
          </Link>

          <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-col gap-1">
            {discount > 0 && (
              <span className="rounded-full bg-[#244D34] px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-[#FAF9F2] shadow-xs">
                {discount}% OFF
              </span>
            )}
            {product.harvestedToday && discount === 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E2EBD4]/95 px-2.5 py-0.5 text-[11px] font-medium text-[#1E3E2A]">
                <Sprout className="h-3 w-3" />
                5 AM Harvest
              </span>
            )}
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.85 }}
            onClick={() => toggleWishlist(product.id)}
            aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#244D34] shadow-xs backdrop-blur-xs transition-colors hover:bg-[#E2EBD4] cursor-pointer"
          >
            <Heart
              className={`h-4 w-4 transition-colors ${
                isWishlisted ? "fill-[#B43C2E] text-[#B43C2E]" : "text-[#244D34]"
              }`}
            />
          </motion.button>
        </div>

        <div className="mt-3 space-y-1">
          <div className="flex items-center justify-between gap-1">
            <span className="truncate text-[11px] font-medium uppercase tracking-wider text-[#5B6960]">
              {regionLabel}
            </span>
            {product.harvestedToday && (
              <span className="shrink-0 text-[11px] font-medium text-[#244D34]">
                Dawn Pick
              </span>
            )}
          </div>

          <Link to={`/product/${product.slug}`} className="block">
            <h3 className="line-clamp-1 font-serif text-[15px] font-semibold text-[#1B2A20] group-hover:text-[#244D34] sm:text-base">
              {product.name}
            </h3>
          </Link>

          <p className="line-clamp-2 min-h-[2.25rem] text-xs leading-relaxed text-[#5B6960]">
            {product.shortDescription}
          </p>
        </div>
      </div>

      <div className="mt-3 space-y-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Select weight for ${product.name}`}>
          {product.variants.map((variant) => {
            const isSelected = variant.id === activeVariant.id;
            return (
              <button
                key={variant.id}
                type="button"
                onClick={() => setSelectedVariantId(variant.id)}
                className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  isSelected
                    ? "border-[#244D34] bg-[#E2EBD4]/70 text-[#193825]"
                    : "border-[#E4E1D2] bg-[#FAF9F2] text-[#5B6960] hover:border-[#244D34]/40"
                }`}
              >
                {variant.weightLabel}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-1.5 border-t border-[#F0EDE0] pt-2.5">
          <div className="flex min-w-0 flex-col">
            <div className="flex flex-wrap items-baseline gap-1 sm:gap-1.5">
              <span className="text-sm font-bold text-[#1B2A20] sm:text-base">
                {formatINR(activeVariant.price)}
              </span>
              {activeVariant.mrp > activeVariant.price && (
                <span className="text-[11px] text-[#7B877E] line-through sm:text-xs">
                  {formatINR(activeVariant.mrp)}
                </span>
              )}
            </div>
          </div>

          {quantity === 0 ? (
            <button
              type="button"
              onClick={() => addItem(product.id, activeVariant.id, 1)}
              className="inline-flex h-8 shrink-0 items-center justify-center rounded-xl border border-[#244D34] bg-[#244D34] px-3 text-[11px] font-semibold tracking-wide text-[#FAF9F2] transition-all hover:bg-[#193825] active:scale-95 cursor-pointer sm:h-9 sm:px-4 sm:text-xs"
            >
              ADD
            </button>
          ) : (
            <div className="inline-flex h-8 shrink-0 items-center overflow-hidden rounded-xl border border-[#244D34] bg-[#E2EBD4]/75 text-[#193825] sm:h-9">
              <button
                type="button"
                onClick={() => updateQuantity(product.id, activeVariant.id, quantity - 1)}
                aria-label={`Decrease quantity of ${product.name}`}
                className="flex h-full w-7 items-center justify-center hover:bg-[#244D34] hover:text-white transition-colors cursor-pointer sm:w-8"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[1.35rem] text-center text-xs font-bold sm:min-w-[1.6rem]">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => updateQuantity(product.id, activeVariant.id, quantity + 1)}
                aria-label={`Increase quantity of ${product.name}`}
                className="flex h-full w-7 items-center justify-center hover:bg-[#244D34] hover:text-white transition-colors cursor-pointer sm:w-8"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </motion.article>
  );
}

