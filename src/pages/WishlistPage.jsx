import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Heart, Trash2 } from "lucide-react";
import { catalogService } from "@/services";
import { useWishlistStore } from "@/store/useWishlistStore";
import { ProductCard } from "@/components/product/ProductCard";
import { EmptyState, ProductGridSkeleton } from "@/components/common/StateFeedback";
import { Button } from "@/components/ui/button";

export default function WishlistPage() {
  const productIds = useWishlistStore((s) => s.productIds);
  const clearWishlist = useWishlistStore((s) => s.clearWishlist);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    catalogService
      .getProducts()
      .then((list) => {
        if (active) {
          setProducts(list);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const savedProducts = products.filter((p) => productIds.includes(p.id));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E1D2] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#244D34]">
            Your Saved Kitchen Staples
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-[#1B2A20]">
            Wishlist
          </h1>
        </div>

        {savedProducts.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={clearWishlist}
            className="gap-1.5 text-[#5B6960]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear Wishlist
          </Button>
        )}
      </div>

      <div className="mt-7">
        {loading ? (
          <ProductGridSkeleton count={4} />
        ) : savedProducts.length === 0 ? (
          <EmptyState
            icon={<Heart className="h-7 w-7" />}
            title="Your wishlist is empty"
            description="Tap the heart icon on any vegetable, leafy green, or pantry staple to save it here for quick weekly reordering."
            actionLabel="Explore Fresh Harvest"
            actionHref="/shop"
          />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 sm:gap-5">
              {savedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
            <div className="mt-8 text-center">
              <Button asChild variant="secondary">
                <Link to="/shop">Continue Browsing Harvest</Link>
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
