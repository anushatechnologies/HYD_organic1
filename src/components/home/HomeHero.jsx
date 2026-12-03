import { Link } from "react-router-dom";

export function HomeHero() {
  return (
    <section className="mx-auto max-w-7xl px-3.5 pt-3.5 sm:px-6 sm:pt-5 lg:px-8">
      <div className="relative h-44 w-full overflow-hidden rounded-2xl border border-[#E4E1D2] bg-[#EEF2E4] sm:h-64 sm:rounded-3xl md:h-80 lg:h-[360px] xl:h-[400px]">
        <Link
          to="/shop"
          aria-label="Fresh basket and wooden crate of Telangana organic vegetables"
          className="block h-full w-full"
        >
          <img
            src="/images/hero-harvest.jpg"
            alt="Fresh basket and wooden crate of Telangana organic vegetables"
            className="h-full w-full object-cover object-center transition-transform duration-500 hover:scale-[1.01]"
          />
        </Link>
      </div>
    </section>
  );
}
