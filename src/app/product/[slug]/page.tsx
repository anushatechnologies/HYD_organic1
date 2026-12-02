import { Suspense } from "react";
import { cacheLife } from "next/cache";
import { notFound } from "next/navigation";
import { PRODUCTS } from "@/data/products";
import { catalogService } from "@/services";
import { ProductDetailClient } from "@/components/product/ProductDetailClient";
import { Skeleton } from "@/components/ui/skeleton";

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ slug: p.slug }));
}

async function getProductWithRelated(slug: string) {
  "use cache";
  cacheLife("hours");
  const product = await catalogService.getProductBySlug(slug);
  if (!product) return null;
  const related = await catalogService.getRelatedProducts(product);
  return { product, related };
}

async function ProductContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const result = await getProductWithRelated(slug);

  if (!result) {
    notFound();
  }

  return (
    <ProductDetailClient
      product={result.product}
      relatedProducts={result.related}
    />
  );
}

export default function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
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
      }
    >
      <ProductContent params={params} />
    </Suspense>
  );
}
