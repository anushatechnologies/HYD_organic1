import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Clock,
  Heart,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Sprout,
  ThermometerSnowflake,
  Truck,
} from "lucide-react";
import { catalogService } from "@/services";
import { calculateDiscountPercent, formatINR } from "@/lib/utils";
import { useCartStore } from "@/store/useCartStore";
import { useLocationStore } from "@/store/useLocationStore";
import { useWishlistStore } from "@/store/useWishlistStore";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProductCard } from "@/components/product/ProductCard";
import { EmptyState } from "@/components/common/StateFeedback";
import { Skeleton } from "@/components/ui/skeleton";

export default function ProductDetailPage() {
  const { slug } = useParams();

  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState("");
  const [selectedVariantId, setSelectedVariantId] = useState("");

  const items = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const openDrawer = useCartStore((s) => s.openDrawer);

  const selectedLocation = useLocationStore((s) => s.selectedLocation);
  const openLocationModal = useLocationStore((s) => s.openLocationModal);

  const wishlistedIds = useWishlistStore((s) => s.productIds);
  const toggleWishlist = useWishlistStore((s) => s.toggleWishlist);

  useEffect(() => {
    let active = true;
    catalogService.getProductBySlug(slug).then(async (found) => {
      if (!active) return;
      if (!found) {
        setProduct(null);
        setLoading(false);
        return;
      }
      setProduct(found);
      setActiveImage(found.images[0]);
      setSelectedVariantId(found.defaultVariantId || found.variants[0]?.id || "");
      const rel = await catalogService.getRelatedProducts(found);
      if (active) {
        setRelatedProducts(rel);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <Skeleton className="aspect-square rounded-3xl lg:col-span-6" />
          <div className="space-y-4 lg:col-span-6">
            <Skeleton className="h-8 w-44" />
            <Skeleton className="h-12 w-3/4" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-36 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <EmptyState
          title="Produce not found"
          description="We couldn't find that item in today's Hyderabad harvest catalog."
          actionLabel="Browse Fresh Harvest"
          actionHref="/shop"
        />
      </div>
    );
  }

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];
  const discount = calculateDiscountPercent(activeVariant.mrp, activeVariant.price);
  const cartItem = items.find(
    (i) => i.productId === product.id && i.variantId === activeVariant.id
  );
  const quantity = cartItem?.quantity ?? 0;
  const isWishlisted = wishlistedIds.includes(product.id);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      <Link
        to="/shop"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#435247] hover:text-[#244D34]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Fresh Harvest
      </Link>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="space-y-3 lg:col-span-6">
          <div className="relative aspect-square overflow-hidden rounded-3xl border border-[#E4E1D2] bg-white">
            <img
              src={activeImage || product.images[0]}
              alt={product.name}
              className="h-full w-full object-cover"
            />
            {discount > 0 && (
              <span className="absolute left-4 top-4 rounded-full bg-[#244D34] px-3 py-1 text-xs font-semibold text-[#FAF9F2]">
                Save {discount}%
              </span>
            )}
          </div>

          {product.images.length > 1 && (
            <div className="flex gap-3">
              {product.images.map((img) => (
                <button
                  key={img}
                  type="button"
                  onClick={() => setActiveImage(img)}
                  className={`relative h-20 w-20 overflow-hidden rounded-2xl border-2 transition-all cursor-pointer ${
                    activeImage === img
                      ? "border-[#244D34]"
                      : "border-[#E4E1D2] opacity-75 hover:opacity-100"
                  }`}
                >
                  <img src={img} alt={product.name} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#E2EBD4] px-3 py-1 text-xs font-semibold text-[#1E3E2A]">
              <MapPin className="h-3.5 w-3.5" />
              {product.sourcing?.region || product.sourcing?.farmRegion || "Hyderabad Farms"}
            </span>
            {product.harvestedToday && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F3F0E3] px-3 py-1 text-xs font-medium text-[#244D34]">
                <Sprout className="h-3.5 w-3.5" />
                5 AM Dawn Harvest
              </span>
            )}
          </div>

          <h1 className="mt-3 font-serif text-3xl font-semibold text-[#1B2A20] sm:text-4xl">
            {product.name}
          </h1>
          {product.localName && (
            <p className="mt-1 text-sm font-medium text-[#5B6960]">
              Local name: {product.localName}
            </p>
          )}

          <p className="mt-4 text-sm leading-relaxed text-[#435247] sm:text-base">
            {product.description}
          </p>

          <div className="mt-6">
            <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#5B6960]">
              Select Pack Size
            </p>
            <div className="flex flex-wrap gap-2.5">
              {product.variants.map((variant) => {
                const selected = variant.id === activeVariant.id;
                const varDiscount = calculateDiscountPercent(variant.mrp, variant.price);
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => setSelectedVariantId(variant.id)}
                    className={`flex flex-col rounded-2xl border px-4 py-2.5 text-left transition-all cursor-pointer ${
                      selected
                        ? "border-[#244D34] bg-[#E2EBD4]/60 shadow-xs"
                        : "border-[#DDD9C8] bg-white hover:border-[#244D34]/40"
                    }`}
                  >
                    <span className="text-sm font-semibold text-[#1B2A20]">
                      {variant.weightLabel}
                    </span>
                    <span className="mt-0.5 text-xs text-[#244D34]">
                      {formatINR(variant.price)}
                      {varDiscount > 0 && (
                        <span className="ml-1.5 text-[#7B877E] line-through">
                          {formatINR(variant.mrp)}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-[#E4E1D2] bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="text-2xl font-bold text-[#1B2A20] sm:text-3xl">
                  {formatINR(activeVariant.price)}
                </span>
                {activeVariant.mrp > activeVariant.price && (
                  <span className="text-sm text-[#7B877E] line-through sm:text-base">
                    {formatINR(activeVariant.mrp)}
                  </span>
                )}
                <span className="text-xs text-[#5B6960]">
                  (Incl. all taxes · {activeVariant.weightLabel})
                </span>
              </div>
              <span className="text-xs font-medium text-[#244D34]">SKU: {activeVariant.sku}</span>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:gap-3">
              {quantity === 0 ? (
                <Button
                  size="lg"
                  onClick={() => addItem(product.id, activeVariant.id, 1)}
                  className="flex-1 gap-2 rounded-xl"
                >
                  <ShoppingBag className="h-4 w-4" />
                  Add to Basket
                </Button>
              ) : (
                <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
                  <div className="inline-flex h-11 shrink-0 items-center overflow-hidden rounded-xl border border-[#244D34] bg-[#E2EBD4]/75 text-[#193825] sm:h-12">
                    <button
                      type="button"
                      onClick={() =>
                        updateQuantity(product.id, activeVariant.id, quantity - 1)
                      }
                      aria-label="Decrease quantity"
                      className="flex h-full w-9 items-center justify-center hover:bg-[#244D34] hover:text-white transition-colors cursor-pointer sm:w-11"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="min-w-[2rem] text-center text-sm font-bold sm:min-w-[2.5rem]">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateQuantity(product.id, activeVariant.id, quantity + 1)
                      }
                      aria-label="Increase quantity"
                      className="flex h-full w-9 items-center justify-center hover:bg-[#244D34] hover:text-white transition-colors cursor-pointer sm:w-11"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  <Button
                    size="lg"
                    onClick={openDrawer}
                    className="h-11 flex-1 rounded-xl px-3 sm:h-12 sm:px-6"
                  >
                    View Basket
                  </Button>
                </div>
              )}

              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => toggleWishlist(product.id)}
                aria-label={isWishlisted ? "Remove from wishlist" : "Save to wishlist"}
                className="h-11 gap-2 rounded-xl px-3.5 sm:h-12 sm:px-5"
              >
                <Heart
                  className={`h-4 w-4 ${
                    isWishlisted ? "fill-[#B43C2E] text-[#B43C2E]" : ""
                  }`}
                />
                <span className="hidden sm:inline">
                  {isWishlisted ? "Saved" : "Save"}
                </span>
              </Button>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EFECE0] pt-3.5 text-xs text-[#5B6960]">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-4 w-4 text-[#244D34]" />
                {selectedLocation ? (
                  <>
                    {selectedLocation.area} ({selectedLocation.pincode}):{" "}
                    <strong className="text-[#1B2A20]">{selectedLocation.deliveryEta}</strong>
                  </>
                ) : (
                  "Select a Hyderabad pincode for delivery timing"
                )}
              </span>
              <button
                type="button"
                onClick={openLocationModal}
                className="font-semibold text-[#244D34] underline cursor-pointer"
              >
                Change
              </button>
            </div>
          </div>

          <Tabs defaultValue="sourcing" className="mt-7">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="sourcing" className="px-2 text-xs sm:px-3.5 sm:text-sm">
                Sourcing
              </TabsTrigger>
              <TabsTrigger value="nutrition" className="px-2 text-xs sm:px-3.5 sm:text-sm">
                Nutrition
              </TabsTrigger>
              <TabsTrigger value="ingredients" className="px-2 text-xs sm:px-3.5 sm:text-sm">
                Ingredients
              </TabsTrigger>
            </TabsList>

            <TabsContent value="sourcing">
              <div className="rounded-2xl border border-[#E4E1D2] bg-white p-4 sm:p-5 space-y-3 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-2 sm:gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6960]">
                      Partner Grower
                    </p>
                    <p className="mt-0.5 font-serif text-lg font-semibold text-[#1B2A20]">
                      {product.sourcing?.farmName || "Hyd Organic Partner Farm"}
                    </p>
                    <p className="text-xs text-[#244D34]">
                      {product.sourcing?.region || "Telangana"}
                    </p>
                  </div>
                  {product.sourcing?.distanceFromHydKm && (
                    <span className="rounded-full bg-[#E2EBD4] px-3 py-1 text-xs font-semibold text-[#1E3E2A]">
                      ~{product.sourcing.distanceFromHydKm} km from Hyd
                    </span>
                  )}
                </div>
                {product.sourcing?.harvestWindow && (
                  <div className="flex items-start gap-2 rounded-xl bg-[#FAF9F2] p-3 text-xs text-[#435247]">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#244D34]" />
                    <div>
                      <strong className="text-[#1B2A20]">Harvest Window: </strong>
                      {product.sourcing.harvestWindow}
                    </div>
                  </div>
                )}
                {product.sourcing?.practiceNote && (
                  <p className="text-sm leading-relaxed text-[#435247]">
                    <strong className="text-[#1B2A20]">Growing Practice: </strong>
                    {product.sourcing.practiceNote}
                  </p>
                )}
              </div>
            </TabsContent>

            <TabsContent value="nutrition">
              <div className="overflow-hidden rounded-2xl border border-[#E4E1D2] bg-white">
                <div className="border-b border-[#EFECE0] bg-[#FAF9F2] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[#5B6960]">
                  Typical Nutritional Values (Per 100 g / Serving)
                </div>
                <div className="divide-y divide-[#EFECE0]">
                  {product.nutrition.map((row) => (
                    <div
                      key={row.nutrient}
                      className="flex items-center justify-between px-5 py-3 text-sm"
                    >
                      <span className="text-[#435247]">{row.nutrient}</span>
                      <span className="font-semibold text-[#1B2A20]">{row.per100g}</span>
                    </div>
                  ))}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="ingredients">
              <div className="rounded-2xl border border-[#E4E1D2] bg-white p-5 space-y-4 text-sm">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6960]">
                    Ingredients
                  </p>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-[#1B2A20]">
                    {product.ingredients.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="flex items-start gap-2.5 rounded-xl bg-[#FAF9F2] p-3.5 text-xs leading-relaxed text-[#435247]">
                  <ThermometerSnowflake className="mt-0.5 h-4 w-4 shrink-0 text-[#244D34]" />
                  <div>
                    <strong className="text-[#1B2A20]">Storage &amp; Kitchen Care: </strong>
                    {product.storageTips}
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <section className="mt-16">
          <h2 className="font-serif text-2xl font-semibold text-[#1B2A20]">
            Often paired in Hyderabad kitchens
          </h2>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-2 md:grid-cols-4 sm:gap-5">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

