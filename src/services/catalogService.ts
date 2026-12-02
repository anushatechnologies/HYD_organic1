import { CATEGORIES } from "@/data/categories";
import { PRODUCTS } from "@/data/products";
import { Category, Product } from "@/types";
import { ServiceError, simulateRequest } from "./apiClient";

export type ProductSortOption = "featured" | "price-asc" | "price-desc" | "discount";

export interface ProductQueryParams {
  categorySlug?: string;
  search?: string;
  featuredOnly?: boolean;
  bestsellersOnly?: boolean;
  harvestedTodayOnly?: boolean;
  sort?: ProductSortOption;
  simulateError?: boolean;
}

function scoreMatch(product: Product, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 1;

  const name = product.name.toLowerCase();
  const local = (product.localName ?? "").toLowerCase();
  const category = product.categorySlug.toLowerCase();
  const tags = product.tags.join(" ").toLowerCase();
  const desc = product.shortDescription.toLowerCase();

  let score = 0;
  if (name === q || local === q) score += 100;
  if (name.startsWith(q) || local.startsWith(q)) score += 60;
  if (name.includes(q)) score += 45;
  if (local.includes(q)) score += 40;
  if (tags.includes(q)) score += 30;
  if (category.includes(q)) score += 20;
  if (desc.includes(q)) score += 10;

  // Tokenized fuzzy partial match
  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.length > 1) {
    const haystack = `${name} ${local} ${tags} ${desc}`;
    const allHit = tokens.every((t) => haystack.includes(t));
    if (allHit) score += 25;
  }

  return score;
}

export const catalogService = {
  async getCategories(): Promise<Category[]> {
    return simulateRequest(() => CATEGORIES, { delayMs: 120 });
  },

  async getCategoryBySlug(slug: string): Promise<Category | undefined> {
    return simulateRequest(
      () => CATEGORIES.find((c) => c.slug === slug),
      { delayMs: 100 }
    );
  },

  async getProducts(params: ProductQueryParams = {}): Promise<Product[]> {
    return simulateRequest(
      () => {
        if (params.simulateError) {
          throw new ServiceError("Could not refresh today's harvest catalog.", 503, true);
        }

        let results = [...PRODUCTS];

        if (params.categorySlug && params.categorySlug !== "all") {
          results = results.filter((p) => p.categorySlug === params.categorySlug);
        }

        if (params.featuredOnly) {
          results = results.filter((p) => p.isFeatured);
        }

        if (params.bestsellersOnly) {
          results = results.filter((p) => p.isBestseller);
        }

        if (params.harvestedTodayOnly) {
          results = results.filter((p) => p.harvestedToday);
        }

        if (params.search && params.search.trim().length > 0) {
          const scored = results
            .map((product) => ({ product, score: scoreMatch(product, params.search!) }))
            .filter((entry) => entry.score > 0)
            .sort((a, b) => b.score - a.score);
          results = scored.map((entry) => entry.product);
        }

        const getDefaultPrice = (p: Product) => {
          const v = p.variants.find((item) => item.id === p.defaultVariantId) ?? p.variants[0];
          return v?.price ?? 0;
        };

        const getDefaultDiscount = (p: Product) => {
          const v = p.variants.find((item) => item.id === p.defaultVariantId) ?? p.variants[0];
          if (!v || v.mrp <= v.price) return 0;
          return ((v.mrp - v.price) / v.mrp) * 100;
        };

        switch (params.sort) {
          case "price-asc":
            results.sort((a, b) => getDefaultPrice(a) - getDefaultPrice(b));
            break;
          case "price-desc":
            results.sort((a, b) => getDefaultPrice(b) - getDefaultPrice(a));
            break;
          case "discount":
            results.sort((a, b) => getDefaultDiscount(b) - getDefaultDiscount(a));
            break;
          case "featured":
          default:
            if (!params.search) {
              results.sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)));
            }
            break;
        }

        return results;
      },
      { delayMs: 160 }
    );
  },

  async searchSuggestions(query: string): Promise<{ products: Product[]; categories: Category[] }> {
    return simulateRequest(
      () => {
        const q = query.trim().toLowerCase();
        if (!q) {
          return {
            products: PRODUCTS.filter((p) => p.isBestseller).slice(0, 5),
            categories: CATEGORIES.slice(0, 4),
          };
        }

        const matchedProducts = PRODUCTS.map((product) => ({
          product,
          score: scoreMatch(product, q),
        }))
          .filter((item) => item.score > 0)
          .sort((a, b) => b.score - a.score)
          .slice(0, 6)
          .map((item) => item.product);

        const matchedCategories = CATEGORIES.filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.localSubtitle.toLowerCase().includes(q) ||
            c.slug.includes(q)
        ).slice(0, 3);

        return { products: matchedProducts, categories: matchedCategories };
      },
      { delayMs: 80 }
    );
  },

  async getProductBySlug(slug: string): Promise<Product | undefined> {
    return simulateRequest(() => PRODUCTS.find((p) => p.slug === slug), { delayMs: 120 });
  },

  async getRelatedProducts(product: Product): Promise<Product[]> {
    return simulateRequest(
      () =>
        PRODUCTS.filter(
          (p) => p.id !== product.id && p.categorySlug === product.categorySlug
        )
          .concat(
            PRODUCTS.filter(
              (p) => p.id !== product.id && p.categorySlug !== product.categorySlug && p.isBestseller
            )
          )
          .slice(0, 4),
      { delayMs: 120 }
    );
  },
};

