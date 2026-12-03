import { Link } from "react-router-dom";
import { ArrowRight, MapPin, Package, Truck } from "lucide-react";
import { HomeHero } from "@/components/home/HomeHero";
import { CategoryShowcase } from "@/components/home/CategoryShowcase";
import { HomeCatalogSection } from "@/components/home/HomeCatalogSection";
import { Button } from "@/components/ui/button";

const FARM_CORRIDORS = [
  {
    region: "Chevella & Moinabad",
    distance: "28–44 km SW of Hyderabad",
    specialty: "Desi Nattu Tomatoes, Baby Palak & Leafy Greens",
  },
  {
    region: "Vikarabad & Shankarpally",
    distance: "39–68 km West",
    specialty: "Tender Okra, Gutti Vankaya & Red Gongura",
  },
  {
    region: "Zaheerabad Drylands",
    distance: "105 km NW",
    specialty: "Rainfed Korralu, Ragi & Bhagwa Pomegranates",
  },
  {
    region: "Nagarkurnool & Nizamabad",
    distance: "128–172 km",
    specialty: "Wood-Pressed Groundnut Oil & Stone-Milled Turmeric",
  },
];

export default function HomePage() {
  return (
    <div className="pb-6">
      <HomeHero />
      <CategoryShowcase />
      <HomeCatalogSection />

      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-[#E4E1D2] bg-white p-6 sm:p-10">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#244D34]">
                Telangana Sourcing Map
              </p>
              <h2 className="mt-2 font-serif text-2xl font-semibold text-[#1B2A20] sm:text-3xl">
                Every item lists its exact farm belt &amp; harvest window.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#5B6960]">
                Instead of vague seals, we share where each batch is grown, how far it travels to our Shamshabad sorting room, and the practical soil and post-harvest methods our partner growers follow.
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#FAF9F2] p-4">
                  <Truck className="h-5 w-5 text-[#244D34]" />
                  <p className="mt-2 font-serif text-lg font-semibold text-[#1B2A20]">
                    &lt; 12 hrs
                  </p>
                  <p className="text-xs text-[#5B6960]">Farm pick to Hyderabad doorstep</p>
                </div>
                <div className="rounded-2xl bg-[#FAF9F2] p-4">
                  <Package className="h-5 w-5 text-[#244D34]" />
                  <p className="mt-2 font-serif text-lg font-semibold text-[#1B2A20]">
                    Kraft &amp; Glass
                  </p>
                  <p className="text-xs text-[#5B6960]">Breathable wraps &amp; apothecary jars</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
              {FARM_CORRIDORS.map((corridor) => (
                <div
                  key={corridor.region}
                  className="flex flex-col justify-between rounded-2xl border border-[#E4E1D2] bg-[#FAF9F2] p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#244D34]">
                        <MapPin className="h-3.5 w-3.5" />
                        {corridor.distance}
                      </span>
                    </div>
                    <h3 className="mt-2 font-serif text-lg font-semibold text-[#1B2A20]">
                      {corridor.region}
                    </h3>
                    <p className="mt-1 text-sm text-[#5B6960]">{corridor.specialty}</p>
                  </div>
                  <Link
                    to="/shop"
                    className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#244D34] hover:underline"
                  >
                    Browse produce from this belt
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

