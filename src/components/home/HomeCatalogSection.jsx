import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { catalogService } from "@/services";
import { ProductCard } from "@/components/product/ProductCard";
import { ErrorState, ProductGridSkeleton } from "@/components/common/StateFeedback";

export function HomeCatalogSection() {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const handleSelectCategory = (slug) => {
    setSelectedCategory(slug);
    setLoading(true);
    setError(null);
  };

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  useEffect(() => {
    let active = true;
    catalogService
      .getCategories()
      .then((cats) => {
        if (active) setCategories(cats);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [reloadKey]);

  useEffect(() => {
    let active = true;
    catalogService
      .getProducts({
        categorySlug: selectedCategory,
        sort: "featured",
      })
      .then((list) => {
        if (!active) return;
        setProducts(selectedCategory === "all" ? list.slice(0, 8) : list);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Could not load products.");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCategory, reloadKey]);

  const filterTabs = [
    { slug: "all", name: "Featured Harvest" },
    ...categories.slice(0, 5).map((c) => ({ slug: c.slug, name: c.name })),
  ];

  return (
    <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#244D34]">
            Direct From Telangana Smallholders
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-[#1B2A20] sm:text-3xl">
            Today&apos;s Fresh Picks
          </h2>
        </div>

        <Link
          to={
            selectedCategory === "all"
              ? "/shop"
              : `/shop?category=${selectedCategory}`
          }
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#244D34] hover:underline"
        >
          Explore full catalog
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto pb-1">
        {filterTabs.map((tab) => {
          const active = selectedCategory === tab.slug;
          return (
            <button
              key={tab.slug}
              type="button"
              onClick={() => handleSelectCategory(tab.slug)}
              className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition-all cursor-pointer sm:text-sm ${
                active
                  ? "border-[#244D34] bg-[#244D34] text-[#FAF9F2]"
                  : "border-[#DDD9C8] bg-white text-[#435247] hover:border-[#244D34]/40 hover:bg-[#E2EBD4]/40"
              }`}
            >
              {tab.name}
            </button>
          );
        })}
      </div>

      <div className="mt-6">
        {loading ? (
          <ProductGridSkeleton count={8} />
        ) : error ? (
          <ErrorState message={error} onRetry={handleRetry} />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 sm:gap-5">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

