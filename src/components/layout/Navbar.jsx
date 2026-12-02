import { Link, useLocation } from "react-router-dom";
import {
  ChevronDown,
  Heart,
  Leaf,
  LogOut,
  MapPin,
  PackageCheck,
  ShoppingBag,
  User,
} from "lucide-react";
import { computeCartTotals, useCartStore } from "@/store/useCartStore";
import { useLocationStore } from "@/store/useLocationStore";
import { useWishlistStore } from "@/store/useWishlistStore";
import { useAuthStore } from "@/store/useAuthStore";
import { formatINR } from "@/lib/utils";
import { SearchBar } from "@/components/search/SearchBar";

const NAV_LINKS = [
  { href: "/shop", label: "Shop All" },
  { href: "/subscriptions", label: "Weekly Boxes" },
  { href: "/orders", label: "Orders" },
];

export function Navbar() {
  const { pathname } = useLocation();
  const items = useCartStore((s) => s.items);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const cartHydrated = useCartStore((s) => s.hasHydrated);

  const selectedLocation = useLocationStore((s) => s.selectedLocation);
  const openLocationModal = useLocationStore((s) => s.openLocationModal);

  const wishlistCount = useWishlistStore((s) => s.productIds.length);
  const wishlistHydrated = useWishlistStore((s) => s.hasHydrated);

  const user = useAuthStore((s) => s.user);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);
  const signOut = useAuthStore((s) => s.signOut);

  const totals = computeCartTotals(items, selectedLocation);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E4E1D2]/90 bg-[#FAF9F2]/95 backdrop-blur-md">
      <div className="bg-[#244D34] px-4 py-1.5 text-center text-[11px] font-medium tracking-wide text-[#E2EBD4] sm:text-xs">
        Morning 6–9 AM &amp; Evening 5–8 PM deliveries across Hyderabad · Free delivery above ₹{selectedLocation.minOrderFreeDelivery}
      </div>

      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 sm:gap-5">
            <Link to="/" className="flex items-center gap-2 shrink-0 group">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#244D34] text-[#E2EBD4] transition-transform group-hover:scale-105">
                <Leaf className="h-5 w-5" />
              </span>
              <div className="leading-tight">
                <span className="font-serif text-lg font-bold tracking-tight text-[#1B2A20] sm:text-xl">
                  Hyd Organic
                </span>
                <span className="block text-[10px] font-medium uppercase tracking-[0.14em] text-[#5B6960]">
                  Hyderabad Farms
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={openLocationModal}
              className="flex items-center gap-1.5 rounded-full border border-[#DDD9C8] bg-white px-3 py-1.5 text-left transition-colors hover:border-[#244D34] hover:bg-[#E2EBD4]/35 cursor-pointer"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#244D34]" />
              <div className="max-w-[130px] sm:max-w-[190px]">
                <span className="block truncate text-xs font-semibold text-[#1B2A20]">
                  {selectedLocation.area}
                </span>
              </div>
              <span className="hidden text-[11px] font-medium text-[#5B6960] sm:inline">
                {selectedLocation.pincode}
              </span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#5B6960]" />
            </button>
          </div>

          <SearchBar className="hidden flex-1 max-w-md lg:block" />

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
              {NAV_LINKS.map((link) => {
                const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
                return (
                  <Link
                    key={link.href}
                    to={link.href}
                    className={`rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
                      active
                        ? "bg-[#E2EBD4] text-[#193825] font-semibold"
                        : "text-[#435247] hover:bg-[#EFECE0] hover:text-[#244D34]"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            <Link
              to="/wishlist"
              aria-label="Wishlist"
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#E4E1D2] bg-white text-[#244D34] transition-colors hover:bg-[#E2EBD4]/60"
            >
              <Heart className="h-4 w-4" />
              {wishlistHydrated && wishlistCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#244D34] px-1 text-[10px] font-bold text-[#FAF9F2]">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <Link
              to="/orders"
              aria-label="Track orders"
              className="hidden h-10 w-10 items-center justify-center rounded-full border border-[#E4E1D2] bg-white text-[#244D34] transition-colors hover:bg-[#E2EBD4]/60 sm:flex md:hidden"
            >
              <PackageCheck className="h-4 w-4" />
            </Link>

            {user ? (
              <button
                type="button"
                onClick={signOut}
                title={`Signed in as ${user.email} (click to sign out)`}
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E4E1D2] bg-white px-3 text-xs font-semibold text-[#244D34] transition-colors hover:bg-[#E2EBD4]/60 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">Sign Out</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={openAuthModal}
                aria-label="Sign in"
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E4E1D2] bg-white px-3 text-xs font-semibold text-[#244D34] transition-colors hover:bg-[#E2EBD4]/60 cursor-pointer"
              >
                <User className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign In</span>
              </button>
            )}

            <button
              type="button"
              onClick={openDrawer}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[#244D34] px-3.5 text-sm font-semibold text-[#FAF9F2] shadow-xs transition-all hover:bg-[#193825] cursor-pointer sm:px-4"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">
                {cartHydrated && totals.totalQuantity > 0
                  ? `${totals.totalQuantity} · ${formatINR(totals.grandTotal)}`
                  : "Basket"}
              </span>
              <span className="sm:hidden">
                {cartHydrated ? totals.totalQuantity : 0}
              </span>
            </button>
          </div>
        </div>

        <div className="mt-2.5 lg:hidden">
          <SearchBar />
        </div>
      </div>
    </header>
  );
}

