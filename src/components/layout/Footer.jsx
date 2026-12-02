import { Link } from "react-router-dom";
import { Leaf, MapPin, Phone, Truck } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-16 w-full border-t border-[#E4E1D2] bg-[#1F422D] pb-24 text-[#E2EBD4] md:pb-12">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-10">
          <div className="space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E2EBD4] text-[#244D34]">
                <Leaf className="h-5 w-5" />
              </span>
              <div>
                <span className="font-serif text-xl font-bold text-[#FAF9F2]">
                  Hyd Organic
                </span>
                <span className="block text-[10px] uppercase tracking-[0.16em] text-[#C5D5B6]">
                  Hyderabad · Telangana
                </span>
              </div>
            </Link>
            <p className="text-sm leading-relaxed text-[#CFE0BE]">
              Bringing dawn-harvested seasonal vegetables, unpolished Deccan millets, and cold-pressed pantry essentials from Telangana smallholders directly to Hyderabad kitchens.
            </p>
          </div>

          <div>
            <h3 className="mb-3.5 text-xs font-semibold uppercase tracking-wider text-[#FAF9F2]">
              Explore Store
            </h3>
            <ul className="space-y-2.5 text-sm text-[#CFE0BE]">
              <li>
                <Link to="/shop" className="hover:text-white transition-colors">
                  All Harvest Produce
                </Link>
              </li>
              <li>
                <Link to="/shop?category=leafy-greens" className="hover:text-white transition-colors">
                  Leafy Greens &amp; Gongura
                </Link>
              </li>
              <li>
                <Link to="/subscriptions" className="hover:text-white transition-colors">
                  Weekly Vegetable Boxes
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="hover:text-white transition-colors">
                  Saved Wishlist
                </Link>
              </li>
              <li>
                <Link to="/orders" className="hover:text-white transition-colors">
                  Track Your Order
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3.5 text-xs font-semibold uppercase tracking-wider text-[#FAF9F2]">
              Partner Farm Regions
            </h3>
            <ul className="space-y-2 text-sm text-[#CFE0BE]">
              <li>Chevella &amp; Moinabad · Country Tomatoes &amp; Greens</li>
              <li>Vikarabad · Tender Okra &amp; Brinjals</li>
              <li>Zaheerabad · Rainfed Millets &amp; Pomegranates</li>
              <li>Nagarkurnool · Wood-Pressed Groundnut Oil</li>
              <li>Nizamabad · Stone-Milled Finger Turmeric</li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#FAF9F2]">
              Hyderabad Dispatch Hub
            </h3>
            <div className="space-y-2.5 text-sm text-[#CFE0BE]">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#E2EBD4]" />
                <span>Packhouse &amp; Cold Room, Shamshabad – Jubilee Hills Route, Hyderabad 500033</span>
              </p>
              <p className="flex items-center gap-2">
                <Truck className="h-4 w-4 shrink-0 text-[#E2EBD4]" />
                <span>6 AM – 9 AM &amp; 5 PM – 8 PM Daily</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0 text-[#E2EBD4]" />
                <span>+91 40 2355 4812 (6 AM – 9 PM)</span>
              </p>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[#315C42] pt-6 text-xs text-[#B5CAA3] sm:flex-row sm:items-center">
          <p>© 2026 Hyd Organic Foods Pvt. Ltd. Serving Hyderabad &amp; Secunderabad.</p>
          <p>Transparent farm-region sourcing · Breathable zero-plastic produce wraps.</p>
        </div>
      </div>
    </footer>
  );
}

