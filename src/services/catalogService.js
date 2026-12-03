import { supabase, resolveMediaUrl } from "@/lib/supabase";
import { useCartStore } from "@/store/useCartStore";
import { ServiceError } from "./apiClient";

function mapCategoryRow(row) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    localSubtitle: row.local_subtitle,
    description: row.description,
    image: resolveMediaUrl(row.image),
    accentColor: row.accent_color,
    featured: Boolean(row.featured),
  };
}

function mapProductRow(row) {
  const variants = [...(row.product_variants ?? [])]
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .map((v) => ({
      id: v.id,
      weightLabel: v.weight_label,
      price: v.price,
      mrp: v.mrp,
      inStock: v.in_stock,
      sku: v.sku,
    }));

  const rawSourcing = row.sourcing ?? {};
  const sourcing = {
    ...rawSourcing,
    region: rawSourcing.region ?? rawSourcing.farmRegion ?? "",
    farmName: rawSourcing.farmName ?? "",
    harvestWindow: rawSourcing.harvestWindow ?? "",
    practiceNote: rawSourcing.practiceNote ?? "",
  };

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    localName: row.local_name ?? undefined,
    categorySlug: row.category_slug,
    shortDescription: row.short_description,
    description: row.description,
    images: Array.isArray(row.images) ? row.images.map(resolveMediaUrl) : [],
    defaultVariantId: row.default_variant_id ?? variants[0]?.id,
    variants,
    tags: row.tags ?? [],
    ingredients: row.ingredients ?? [],
    nutrition: Array.isArray(row.nutrition) ? row.nutrition : [],
    sourcing,
    storageTips: row.storage_tips ?? "",
    isFeatured: Boolean(row.is_featured),
    isBestseller: Boolean(row.is_bestseller),
    isSeasonal: Boolean(row.is_seasonal),
    harvestedToday: Boolean(row.harvested_today),
  };
}

let categoriesCache = null;
let categoriesPromise = null;
let productsCache = null;
let productsPromise = null;

async function fetchCategoriesSource() {
  if (categoriesCache) return categoriesCache;
  if (categoriesPromise) return categoriesPromise;

  categoriesPromise = (async () => {
    if (!supabase) {
      throw new ServiceError("Supabase database is not configured.", 503, true);
    }
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error) {
      throw new ServiceError(
        error.message || "Could not load categories from database.",
        500,
        true
      );
    }
    categoriesCache = (data ?? []).map(mapCategoryRow);
    return categoriesCache;
  })();

  try {
    return await categoriesPromise;
  } finally {
    categoriesPromise = null;
  }
}

async function fetchProductsSource() {
  if (productsCache) return productsCache;
  if (productsPromise) return productsPromise;

  productsPromise = (async () => {
    if (!supabase) {
      throw new ServiceError("Supabase database is not configured.", 503, true);
    }
    const { data, error } = await supabase
      .from("products")
      .select("*, product_variants:product_variants!product_id(*)")
      .eq("is_active", true);
    if (error) {
      throw new ServiceError(
        error.message || "Could not load products from database.",
        500,
        true
      );
    }
    const mapped = (data ?? []).map(mapProductRow).filter((p) => p.variants.length > 0);
    productsCache = mapped;
    useCartStore.getState().setCatalogProducts(mapped);
    return productsCache;
  })();

  try {
    return await productsPromise;
  } finally {
    productsPromise = null;
  }
}

function scoreMatch(product, query) {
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

  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.length > 1) {
    const haystack = `${name} ${local} ${tags} ${desc}`;
    const allHit = tokens.every((t) => haystack.includes(t));
    if (allHit) score += 25;
  }

  return score;
}

export const catalogService = {
  async getCategories() {
    return fetchCategoriesSource();
  },

  async getCategoryBySlug(slug) {
    const cats = await fetchCategoriesSource();
    return cats.find((c) => c.slug === slug);
  },

  async getProducts(params = {}) {
    let results = [...(await fetchProductsSource())];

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
        .map((product) => ({ product, score: scoreMatch(product, params.search) }))
        .filter((entry) => entry.score > 0)
        .sort((a, b) => b.score - a.score);
      results = scored.map((entry) => entry.product);
    }

    const getDefaultPrice = (p) => {
      const v = p.variants.find((item) => item.id === p.defaultVariantId) ?? p.variants[0];
      return v?.price ?? 0;
    };

    const getDefaultDiscount = (p) => {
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

  async searchSuggestions(query) {
    const [allProducts, allCategories] = await Promise.all([
      fetchProductsSource(),
      fetchCategoriesSource(),
    ]);
    const q = query.trim().toLowerCase();
    if (!q) {
      return {
        products: allProducts.filter((p) => p.isBestseller).slice(0, 5),
        categories: allCategories.slice(0, 4),
      };
    }

    const matchedProducts = allProducts
      .map((product) => ({
        product,
        score: scoreMatch(product, q),
      }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map((item) => item.product);

    const matchedCategories = allCategories
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.localSubtitle.toLowerCase().includes(q) ||
          c.slug.includes(q)
      )
      .slice(0, 3);

    return { products: matchedProducts, categories: matchedCategories };
  },

  async getProductBySlug(slug) {
    if (!supabase) {
      throw new ServiceError("Supabase database is not configured.", 503, true);
    }
    const { data, error } = await supabase
      .from("products")
      .select("*, product_variants:product_variants!product_id(*)")
      .eq("slug", slug)
      .eq("is_active", true)
      .maybeSingle();
    if (error) {
      throw new ServiceError(
        error.message || "Could not load product from database.",
        500,
        true
      );
    }
    if (!data) return null;
    const mapped = mapProductRow(data);
    return mapped.variants.length > 0 ? mapped : null;
  },

  async getHomeBanners() {
    if (!supabase) return [];
    try {
      const { data, error } = await supabase
        .from("banners")
        .select("id, title, image, mobile_image, cta_link, placement")
        .eq("is_active", true)
        .eq("placement", "home_hero")
        .order("sort_order", { ascending: true });
      if (error || !Array.isArray(data)) return [];
      return data.map((row) => ({
        id: row.id,
        title: row.title,
        image: resolveMediaUrl(row.image),
        mobileImage: row.mobile_image ? resolveMediaUrl(row.mobile_image) : "",
        href: row.cta_link || "/shop",
      }));
    } catch {
      return [];
    }
  },

  async getRelatedProducts(product) {
    const all = await fetchProductsSource();
    return all
      .filter((p) => p.id !== product.id && p.categorySlug === product.categorySlug)
      .concat(
        all.filter(
          (p) => p.id !== product.id && p.categorySlug !== product.categorySlug && p.isBestseller
        )
      )
      .slice(0, 4);
  },
};
