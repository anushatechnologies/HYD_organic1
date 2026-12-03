import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { catalogService } from "@/services";

const DEFAULT_HERO = {
  id: "default-harvest",
  title: "Fresh basket and wooden crate of Telangana organic vegetables",
  image: "/images/hero-harvest.jpg",
  mobileImage: "",
  href: "/shop",
};

export function HomeHero() {
  const [banner, setBanner] = useState(DEFAULT_HERO);

  useEffect(() => {
    let active = true;
    catalogService.getHomeBanners().then((list) => {
      if (active && list.length > 0 && list[0].image) {
        setBanner(list[0]);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="mx-auto max-w-7xl px-3.5 pt-3.5 sm:px-6 sm:pt-5 lg:px-8">
      <div className="relative h-44 w-full overflow-hidden rounded-2xl border border-[#E4E1D2] bg-[#EEF2E4] sm:h-64 sm:rounded-3xl md:h-80 lg:h-[360px] xl:h-[400px]">
        <Link
          to={banner.href || "/shop"}
          aria-label={banner.title}
          className="block h-full w-full"
        >
          <picture>
            {banner.mobileImage && (
              <source media="(max-width: 639px)" srcSet={banner.mobileImage} />
            )}
            <img
              src={banner.image}
              alt={banner.title}
              className="h-full w-full object-cover object-center transition-transform duration-500 hover:scale-[1.01]"
            />
          </picture>
        </Link>
      </div>
    </section>
  );
}
