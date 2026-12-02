"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, Sprout, X } from "lucide-react";
import { CATEGORIES } from "@/data/categories";
import { catalogService, ProductSortOption } from "@/services";
import { Product } from "@/types";
import { ProductCard } from "@/components/product/ProductCard";
import {
  EmptyState,
  ErrorState,
  ProductGridSkeleton,
} from "@/components/common/StateFeedback";
import { Button } from "@/components/ui/button";

export function ShopCatalogClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const categorySlug = searchParams.get("category") ?? "all";
  const searchQuery = searchParams.get("q") ?? "";

  const [sortBy, setSortBy] = useState<ProductSortOption>("featured");
  const [harvestedTodayOnly, setHarvestedTodayOnly] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  useEffect(() => {
    let active = true;
    catalogService
      .getProducts({
        categorySlug,
        search: searchQuery,
        harvestedTodayOnly,
        sort: sortBy,
      })
      .then((list) => {
        if (!active) return;
        setProducts(list);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load harvest catalog.");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [categorySlug, searchQuery, sortBy, harvestedTodayOnly, reloadKey]);

  const updateCategory = (slug: string) => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams(searchParams.toString());
    if (slug === "all") {
      params.delete("category");
    } else {
      params.set("category", slug);
    }
    const qs = params.toString();
    router.replace(qs ? `/shop?${qs}` : "/shop", { scroll: false });
  };

  const clearSearch = () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams(searchParams.toString());
    params.delete("q");
    const qs = params.toString();
    router.replace(qs ? `/shop?${qs}` : "/shop", { scroll: false });
  };

  const activeCategoryObj = CATEGORIES.find((c) => c.slug === categorySlug);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header Banner */}
      <div className="rounded-3xl border border-[#E4E1D2] bg-[#EEF2E4]/75 p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#244D34]">
          Hyd Organic Storefront
        </p>
        <div className="mt-1 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-[#1B2A20] sm:text-4xl">
              {activeCategoryObj ? activeCategoryObj.name : "All Fresh Harvest & Pantry"}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#435247]">
              {activeCategoryObj
                ? activeCategoryObj.description
                : "Browse dawn-picked vegetables, crisp Telangana greens, orchard fruits, unpolished millets, and cold-pressed pantry staples."}
            </p>
          </div>
          <div className="shrink-0 text-sm font-medium text-[#244D34]">
            {loading ? "Refreshing..." : `${products.length} items available`}
          </div>
        </div>
      </div>

      {/* Category Chips + Filter Controls */}
      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => updateCategory("all")}
            className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition-colors cursor-pointer sm:text-sm ${
              categorySlug === "all"
                ? "border-[#244D34] bg-[#244D34] text-[#FAF9F2]"
                : "border-[#DDD9C8] bg-white text-[#435247] hover:bg-[#E2EBD4]/40"
            }`}
          >
            All Aisles
          </button>
          {CATEGORIES.map((cat) => {
            const active = categorySlug === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => updateCategory(cat.slug)}
                className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition-colors cursor-pointer sm:text-sm ${
                  active
                    ? "border-[#244D34] bg-[#244D34] text-[#FAF9F2]"
                    : "border-[#DDD9C8] bg-white text-[#435247] hover:bg-[#E2EBD4]/40"
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setHarvestedTodayOnly((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              harvestedTodayOnly
                ? "border-[#244D34] bg-[#E2EBD4] text-[#193825]"
                : "border-[#DDD9C8] bg-white text-[#435247] hover:bg-[#FAF9F2]"
            }`}
          >
            <Sprout className="h-3.5 w-3.5" />
            5 AM Harvest Only
          </button>

          <div className="inline-flex items-center gap-2 rounded-xl border border-[#DDD9C8] bg-white px-3 py-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#5B6960]" />
            <label htmlFor="shop-sort" className="sr-only">
              Sort products
            </label>
            <select
              id="shop-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as ProductSortOption)}
              className="bg-transparent text-xs font-semibold text-[#1B2A20] focus:outline-none cursor-pointer"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="discount">Highest Savings</option>
            </select>
          </div>
        </div>
      </div>

      {/* Active Search Tag */}
      {searchQuery && (
        <div className="mt-4 flex items-center gap-2">
          <span className="text-xs text-[#5B6960]">Search results for:</span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E2EBD4] px-3 py-1 text-xs font-semibold text-[#193825]">
            &ldquo;{searchQuery}&rdquo;
            <button
              type="button"
              onClick={clearSearch}
              aria-label="Clear search query"
              className="rounded-full p-0.5 hover:bg-[#244D34]/15 cursor-pointer"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        </div>
      )}

      {/* Grid */}
      <div className="mt-6">
        {loading ? (
          <ProductGridSkeleton count={8} />
        ) : error ? (
          <ErrorState message={error} onRetry={handleRetry} />
        ) : products.length === 0 ? (
          <EmptyState
            title="No matching produce found"
            description="Try clearing your search filter or switching aisles to view today's available Telangana harvest."
            actionLabel="Reset All Filters"
            onAction={() => {
              setLoading(true);
              setError(null);
              setHarvestedTodayOnly(false);
              setSortBy("featured");
              router.replace("/shop");
            }}
          />
        ) : (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 sm:gap-5">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>

      {/* Quick Link to Subscriptions */}
      {!loading && !error && products.length > 0 && (
        <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#E4E1D2] bg-white p-5 sm:flex-row sm:items-center">
          <div>
            <p className="font-serif text-lg font-semibold text-[#1B2A20]">
              Want weekly deliveries on autopilot?
            </p>
            <p className="text-sm text-[#5B6960]">
              Save up to 17% on Essentials and Family Table weekly vegetable boxes.
            </p>
          </div>
          <Button variant="secondary" onClick={() => router.push("/subscriptions")}>
            Customize Weekly Box
          </Button>
        </div>
      )}
    </div>
  );
}

