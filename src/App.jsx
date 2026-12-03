import { Component, Suspense, lazy, useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { LocationModal } from "@/components/location/LocationModal";
import { AuthModal } from "@/components/auth/AuthModal";
import { catalogService, locationService } from "@/services";
import { useAuthStore } from "@/store/useAuthStore";
import { ErrorState, ProductGridSkeleton } from "@/components/common/StateFeedback";
import HomePage from "@/pages/HomePage";

const ShopPage = lazy(() => import("@/pages/ShopPage"));
const ProductDetailPage = lazy(() => import("@/pages/ProductDetailPage"));
const CartPage = lazy(() => import("@/pages/CartPage"));
const WishlistPage = lazy(() => import("@/pages/WishlistPage"));
const CheckoutPage = lazy(() => import("@/pages/CheckoutPage"));
const SubscriptionsPage = lazy(() => import("@/pages/SubscriptionsPage"));
const OrdersPage = lazy(() => import("@/pages/OrdersPage"));
const OrderTrackingPage = lazy(() => import("@/pages/OrderTrackingPage"));
const NotFoundPage = lazy(() => import("@/pages/NotFoundPage"));

function PageFallback() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <ProductGridSkeleton count={4} />
    </div>
  );
}

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="mx-auto max-w-2xl px-4 py-16">
          <ErrorState
            title="Something went wrong in the kitchen"
            message={
              this.state.error?.message ||
              "An unexpected error occurred while loading Hyd Organic."
            }
            onRetry={() => this.setState({ error: null })}
          />
        </div>
      );
    }
    return this.props.children;
  }
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
  return null;
}

export default function App() {
  const initAuth = useAuthStore((s) => s.initAuth);

  useEffect(() => {
    const unsubscribe = initAuth();
    catalogService.getProducts().catch(() => {});
    locationService.getServiceableLocations().catch(() => {});
    return () => unsubscribe?.();
  }, [initAuth]);

  return (
    <BrowserRouter>
      <ScrollToTop />
      <div className="min-h-screen w-full flex flex-col overflow-x-clip bg-[#FAF9F2] text-[#1B2A20]">
        <Navbar />
        <main className="flex-1">
          <AppErrorBoundary>
            <Suspense fallback={<PageFallback />}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/shop" element={<ShopPage />} />
                <Route path="/product/:slug" element={<ProductDetailPage />} />
                <Route path="/cart" element={<CartPage />} />
                <Route path="/wishlist" element={<WishlistPage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/subscriptions" element={<SubscriptionsPage />} />
                <Route path="/orders" element={<OrdersPage />} />
                <Route path="/orders/:id" element={<OrderTrackingPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </AppErrorBoundary>
        </main>
        <Footer />
        <MobileBottomNav />
        <CartDrawer />
        <LocationModal />
        <AuthModal />
      </div>
    </BrowserRouter>
  );
}
