import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";

const PROMO_SLIDES = [
  {
    id: "dawn-harvest",
    href: "/shop",
    image: "/images/hero-harvest.jpg",
    imageAlt: "Fresh basket and wooden crate of Telangana organic vegetables",
  },
  {
    id: "weekly-crate",
    href: "/subscriptions",
    image: "/images/banner-subscription.jpg",
    imageAlt: "Curated weekly organic farm box with fresh leafy greens and vegetables",
  },
];

export function HomeHero() {
  const [slideIndex, setSlideIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % PROMO_SLIDES.length);
    }, 5500);
    return () => clearInterval(interval);
  }, []);

  const slide = PROMO_SLIDES[slideIndex];

  const handlePrev = (e) => {
    e.preventDefault();
    setSlideIndex((prev) => (prev - 1 + PROMO_SLIDES.length) % PROMO_SLIDES.length);
  };

  const handleNext = (e) => {
    e.preventDefault();
    setSlideIndex((prev) => (prev + 1) % PROMO_SLIDES.length);
  };

  return (
    <section className="mx-auto max-w-7xl px-3.5 pt-3.5 sm:px-6 sm:pt-5 lg:px-8">
      <div className="group relative h-44 w-full overflow-hidden rounded-2xl border border-[#E4E1D2] bg-[#EEF2E4] sm:h-64 sm:rounded-3xl md:h-80 lg:h-[360px] xl:h-[400px]">
        <Link
          to={slide.href}
          aria-label={slide.imageAlt}
          className="block h-full w-full"
        >
          <AnimatePresence mode="wait">
            <motion.img
              key={slide.id}
              src={slide.image}
              alt={slide.imageAlt}
              initial={{ opacity: 0.45, scale: 1.02 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0.45 }}
              transition={{ duration: 0.45 }}
              className="h-full w-full object-cover object-center"
            />
          </AnimatePresence>
        </Link>

        {/* Subtle icon-only slide controls */}
        <button
          type="button"
          onClick={handlePrev}
          aria-label="Previous banner"
          className="absolute left-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-[#244D34] shadow-sm backdrop-blur-xs transition-opacity hover:bg-white cursor-pointer sm:flex sm:opacity-0 sm:group-hover:opacity-100"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={handleNext}
          aria-label="Next banner"
          className="absolute right-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-[#244D34] shadow-sm backdrop-blur-xs transition-opacity hover:bg-white cursor-pointer sm:flex sm:opacity-0 sm:group-hover:opacity-100"
        >
          <ChevronRight className="h-4 w-4" />
        </button>

        <div
          className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/25 px-2.5 py-1 backdrop-blur-xs sm:bottom-3.5"
          role="tablist"
          aria-label="Banner slides"
        >
          {PROMO_SLIDES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              onClick={() => setSlideIndex(idx)}
              aria-label={`Show banner ${idx + 1}`}
              aria-selected={slideIndex === idx}
              className={`h-1.5 rounded-full transition-all cursor-pointer sm:h-2 ${
                slideIndex === idx
                  ? "w-6 bg-white"
                  : "w-1.5 bg-white/55 hover:bg-white/80 sm:w-2"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
