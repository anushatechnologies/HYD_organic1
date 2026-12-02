"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CalendarSync, Clock, MapPin, Sprout } from "lucide-react";
import { useLocationStore } from "@/store/useLocationStore";
import { Button } from "@/components/ui/button";

const PROMO_SLIDES = [
  {
    id: "dawn-harvest",
    eyebrow: "Telangana Peri-Urban Farms · 5 AM Harvest",
    headline: "From Chevella & Vikarabad soils to your Hyderabad kitchen by morning.",
    subcopy:
      "Country tomatoes, red-stemmed gongura, wood-pressed groundnut oil, and rainfed Deccan millets—harvested to order and packed plastic-free.",
    ctaLabel: "Shop Today’s Harvest",
    ctaHref: "/shop",
    secondaryLabel: "Weekly Veg Boxes",
    secondaryHref: "/subscriptions",
    image: "/images/hero-harvest.jpg",
    imageAlt: "Fresh basket and wooden crate of Telangana vegetables in morning light",
    tag: "Use code HYDFRESH10 for 10% off above ₹599",
  },
  {
    id: "weekly-crate",
    eyebrow: "Customizable Weekly Subscriptions",
    headline: "Your family’s weekly vegetable crate, picked at sunrise.",
    subcopy:
      "Choose Essentials (3.5–4 kg) or Family Table (6.5–7.5 kg), swap out vegetables you skip, and pause anytime with zero penalties.",
    ctaLabel: "Build Your Weekly Box",
    ctaHref: "/subscriptions",
    secondaryLabel: "Browse Leafy Greens",
    secondaryHref: "/shop?category=leafy-greens",
    image: "/images/banner-subscription.jpg",
    imageAlt: "Curated weekly farm box with fresh leafy greens, carrots, tomatoes and limes",
    tag: "Delivered 6–9 AM every Saturday or Wednesday",
  },
];

export function HomeHero() {
  const [slideIndex, setSlideIndex] = useState(0);
  const selectedLocation = useLocationStore((s) => s.selectedLocation);
  const openLocationModal = useLocationStore((s) => s.openLocationModal);

  useEffect(() => {
    const interval = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % PROMO_SLIDES.length);
    }, 6500);
    return () => clearInterval(interval);
  }, []);

  const slide = PROMO_SLIDES[slideIndex];

  return (
    <section className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 sm:pt-7 lg:px-8">
      <div className="relative overflow-hidden rounded-3xl border border-[#E4E1D2] bg-[#EEF2E4]">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Editorial Copy Column */}
          <div className="relative z-10 flex flex-col justify-between p-6 sm:p-10 lg:col-span-6 lg:p-12">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#244D34] px-3 py-1 text-xs font-medium text-[#FAF9F2]">
                  <Sprout className="h-3.5 w-3.5" />
                  {slide.eyebrow}
                </span>
                <button
                  type="button"
                  onClick={openLocationModal}
                  className="inline-flex items-center gap-1 rounded-full bg-white/85 px-3 py-1 text-xs font-medium text-[#244D34] hover:bg-white transition-colors cursor-pointer"
                >
                  <MapPin className="h-3 w-3" />
                  {selectedLocation.area} · {selectedLocation.pincode}
                </button>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={slide.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.35 }}
                  className="mt-5"
                >
                  <h1 className="font-serif text-3xl font-semibold leading-[1.14] tracking-tight text-[#1B2A20] sm:text-4xl lg:text-[2.75rem]">
                    {slide.headline}
                  </h1>
                  <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#435247] sm:text-base">
                    {slide.subcopy}
                  </p>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <Button asChild size="lg" className="gap-2 rounded-full px-6">
                      <Link href={slide.ctaHref}>
                        {slide.ctaLabel}
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                    <Button
                      asChild
                      variant="outline"
                      size="lg"
                      className="rounded-full bg-white/85 px-5"
                    >
                      <Link href={slide.secondaryHref}>
                        <CalendarSync className="h-4 w-4" />
                        {slide.secondaryLabel}
                      </Link>
                    </Button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#D3DEC2] pt-4">
              <div className="flex items-center gap-2 text-xs font-medium text-[#244D34]">
                <Clock className="h-3.5 w-3.5" />
                <span>{slide.tag}</span>
              </div>

              <div className="flex items-center gap-2" role="tablist" aria-label="Hero slides">
                {PROMO_SLIDES.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    onClick={() => setSlideIndex(idx)}
                    aria-label={`Show banner ${idx + 1}`}
                    aria-selected={slideIndex === idx}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      slideIndex === idx
                        ? "w-7 bg-[#244D34]"
                        : "w-2 bg-[#244D34]/25 hover:bg-[#244D34]/50"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Photography Column */}
          <div className="relative min-h-[250px] sm:min-h-[340px] lg:col-span-6 lg:min-h-[460px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={slide.id}
                initial={{ opacity: 0.4, scale: 1.03 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0.4 }}
                transition={{ duration: 0.5 }}
                className="relative h-full w-full min-h-[250px] sm:min-h-[340px] lg:min-h-[460px]"
              >
                <Image
                  src={slide.image}
                  alt={slide.imageAlt}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

