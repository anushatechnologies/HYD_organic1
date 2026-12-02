import type { Metadata } from "next";
import { Suspense } from "react";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { LocationModal } from "@/components/location/LocationModal";

export const metadata: Metadata = {
  title: "Hyd Organic | Dawn-Harvested Groceries in Hyderabad",
  description:
    "Fresh Telangana vegetables, leafy greens, cold-pressed oils, A2 bilona ghee, and rainfed millets delivered across Hyderabad & Secunderabad.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#FAF9F2] text-[#1B2A20]">
        <Suspense fallback={<div className="h-24 border-b border-[#E4E1D2] bg-[#FAF9F2]" />}>
          <Navbar />
        </Suspense>
        <main className="flex-1">{children}</main>
        <Footer />
        <Suspense fallback={null}>
          <MobileBottomNav />
        </Suspense>
        <CartDrawer />
        <LocationModal />
      </body>
    </html>
  );
}
