"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarSync, Home, LayoutGrid, PackageCheck, ShoppingBag } from "lucide-react";
import { computeCartTotals, useCartStore } from "@/store/useCartStore";

export function MobileBottomNav() {
  const pathname = usePathname();
  const items = useCartStore((s) => s.items);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const hasHydrated = useCartStore((s) => s.hasHydrated);

  const { totalQuantity } = computeCartTotals(items);

  const navItems = [
    { href: "/", label: "Home", icon: Home },
    { href: "/shop", label: "Shop", icon: LayoutGrid },
    { href: "/subscriptions", label: "Veg Box", icon: CalendarSync },
    { href: "/orders", label: "Orders", icon: PackageCheck },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#E4E1D2] bg-white/95 backdrop-blur-md md:hidden"
    >
      <div className="grid grid-cols-5 items-center py-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition-colors ${
                isActive ? "text-[#244D34] font-semibold" : "text-[#68756C]"
              }`}
            >
              <span
                className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                  isActive ? "bg-[#E2EBD4]" : ""
                }`}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span>{item.label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={openDrawer}
          className="relative flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium text-[#244D34] cursor-pointer"
        >
          <span className="relative flex h-7 w-11 items-center justify-center rounded-full bg-[#244D34] text-[#FAF9F2]">
            <ShoppingBag className="h-4 w-4" />
            {hasHydrated && totalQuantity > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E2EBD4] px-1 text-[10px] font-bold text-[#193825]">
                {totalQuantity}
              </span>
            )}
          </span>
          <span className="font-semibold">Basket</span>
        </button>
      </div>
    </nav>
  );
}

