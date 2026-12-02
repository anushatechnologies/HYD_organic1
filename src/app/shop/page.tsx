import { Suspense } from "react";
import { ShopCatalogClient } from "@/components/shop/ShopCatalogClient";
import { ProductGridSkeleton } from "@/components/common/StateFeedback";

export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <ProductGridSkeleton count={8} />
        </div>
      }
    >
      <ShopCatalogClient />
    </Suspense>
  );
}

