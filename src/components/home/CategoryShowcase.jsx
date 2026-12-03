import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { catalogService } from "@/services";
import { Skeleton } from "@/components/ui/skeleton";

export function CategoryShowcase() {
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    catalogService
      .getCategories()
      .then((cats) => {
        if (!active) return;
        setFeatured(cats.filter((c) => c.featured));
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!loading && featured.length === 0) {
    return null;
  }

  return (
    <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#244D34]">
            Shop by Aisle
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-[#1B2A20] sm:text-3xl">
            Regional Harvest &amp; Pantry
          </h2>
        </div>
        <Link
          to="/shop"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#244D34] hover:underline"
        >
          View all aisles
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6 sm:gap-4">
        {loading
          ? Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="aspect-square rounded-2xl" />
            ))
          : featured.map((category) => (
              <Link
                key={category.id}
                to={`/shop?category=${category.slug}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[#E4E1D2] bg-white p-2.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#244D34]/40 hover:shadow-md"
              >
                <div
                  className="relative aspect-square overflow-hidden rounded-xl"
                  style={{ backgroundColor: category.accentColor }}
                >
                  <img
                    src={category.image}
                    alt={category.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="mt-2.5 px-1 pb-1">
                  <h3 className="font-serif text-sm font-semibold leading-snug text-[#1B2A20] group-hover:text-[#244D34] sm:text-[15px]">
                    {category.name}
                  </h3>
                  <p className="mt-0.5 line-clamp-1 text-[11px] text-[#5B6960]">
                    {category.localSubtitle}
                  </p>
                </div>
              </Link>
            ))}
      </div>
    </section>
  );
}
