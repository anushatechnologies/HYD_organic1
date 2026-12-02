"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Clock, Search, X } from "lucide-react";
import { catalogService } from "@/services";
import { useSearchStore } from "@/store/useSearchStore";
import { formatINR } from "@/lib/utils";
import { Category, Product } from "@/types";

export function SearchBar({
  className = "",
  onNavigate,
}: {
  className?: string;
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const { recentSearches, addRecentSearch, clearRecentSearches } = useSearchStore();

  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await catalogService.searchSuggestions(query);
        if (active) {
          setProducts(res.products);
          setCategories(res.categories);
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 120);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, isOpen]);

  const submitSearch = (term: string) => {
    const trimmed = term.trim();
    if (!trimmed) return;
    addRecentSearch(trimmed);
    setIsOpen(false);
    onNavigate?.();
    router.push(`/shop?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitSearch(query);
        }}
        className="relative"
      >
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6960]" />
        <input
          type="search"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          placeholder='Search "Gongura", "A2 Ghee", "Korralu"...'
          aria-label="Search organic groceries"
          className="h-10 w-full rounded-full border border-[#DDD9C8] bg-white pl-10 pr-9 text-sm text-[#1B2A20] placeholder:text-[#7B877E] focus:border-[#244D34] focus:outline-none focus:ring-2 focus:ring-[#244D34]/20 transition-all"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[#7B877E] hover:bg-[#E2EBD4] hover:text-[#244D34] cursor-pointer"
            aria-label="Clear search"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </form>

      {isOpen && (
        <div className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-2xl border border-[#E4E1D2] bg-white shadow-xl">
          {!query.trim() && recentSearches.length > 0 && (
            <div className="border-b border-[#EFECE0] px-4 py-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5B6960]">
                  Recent &amp; Popular in Hyderabad
                </span>
                <button
                  type="button"
                  onClick={clearRecentSearches}
                  className="text-xs text-[#5B6960] hover:text-[#244D34] cursor-pointer"
                >
                  Clear
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {recentSearches.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => {
                      setQuery(term);
                      submitSearch(term);
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-[#FAF9F2] border border-[#E4E1D2] px-2.5 py-1 text-xs font-medium text-[#244D34] hover:bg-[#E2EBD4] transition-colors cursor-pointer"
                  >
                    <Clock className="h-3 w-3 opacity-65" />
                    {term}
                  </button>
                ))}
              </div>
            </div>
          )}

          {categories.length > 0 && (
            <div className="border-b border-[#EFECE0] px-4 py-2.5">
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5B6960]">
                Categories
              </p>
              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/shop?category=${cat.slug}`}
                    onClick={() => {
                      setIsOpen(false);
                      onNavigate?.();
                    }}
                    className="rounded-lg bg-[#E2EBD4]/60 px-2.5 py-1 text-xs font-medium text-[#244D34] hover:bg-[#E2EBD4]"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="max-h-80 overflow-y-auto p-2">
            {loading ? (
              <div className="px-3 py-6 text-center text-xs text-[#5B6960]">
                Searching fresh harvest...
              </div>
            ) : products.length === 0 ? (
              <div className="px-3 py-6 text-center text-sm text-[#5B6960]">
                No matches for &ldquo;{query}&rdquo;. Try &ldquo;Tomatoes&rdquo;, &ldquo;Millet&rdquo;, or &ldquo;Ghee&rdquo;.
              </div>
            ) : (
              <>
                {products.map((product) => {
                  const defaultVar =
                    product.variants.find((v) => v.id === product.defaultVariantId) ??
                    product.variants[0];
                  return (
                    <Link
                      key={product.id}
                      href={`/product/${product.slug}`}
                      onClick={() => {
                        if (query.trim()) addRecentSearch(query.trim());
                        setIsOpen(false);
                        onNavigate?.();
                      }}
                      className="flex items-center gap-3 rounded-xl p-2 hover:bg-[#FAF9F2] transition-colors"
                    >
                      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-[#F5F3E8]">
                        <Image
                          src={product.images[0]}
                          alt={product.name}
                          fill
                          sizes="44px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#1B2A20]">
                          {product.name}
                        </p>
                        <p className="truncate text-xs text-[#5B6960]">
                          {product.localName ? `${product.localName} · ` : ""}
                          {defaultVar.weightLabel}
                        </p>
                      </div>
                      <span className="text-sm font-semibold text-[#244D34]">
                        {formatINR(defaultVar.price)}
                      </span>
                    </Link>
                  );
                })}
                {query.trim() && (
                  <button
                    type="button"
                    onClick={() => submitSearch(query)}
                    className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#E2EBD4]/50 py-2.5 text-xs font-semibold text-[#244D34] hover:bg-[#E2EBD4] transition-colors cursor-pointer"
                  >
                    View all results for &ldquo;{query.trim()}&rdquo;
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

