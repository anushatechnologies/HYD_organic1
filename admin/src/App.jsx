import { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AdminLayout } from "@/components/AdminLayout";
import { AdminLoginGate } from "@/components/AdminLoginGate";
import { AdminAuthProvider, useAdminAuth } from "@/context/AdminAuthContext";

const OverviewPage = lazy(() => import("@/pages/OverviewPage"));
const OrdersPage = lazy(() => import("@/pages/OrdersPage"));
const ProductsPage = lazy(() => import("@/pages/ProductsPage"));
const CategoriesPage = lazy(() => import("@/pages/CategoriesPage"));
const SubscriptionsPromosPage = lazy(() => import("@/pages/SubscriptionsPromosPage"));
const ZonesSlotsPage = lazy(() => import("@/pages/ZonesSlotsPage"));
const MediaStoragePage = lazy(() => import("@/pages/MediaStoragePage"));

function PageLoader() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center text-sm font-medium text-[#5B6960]">
      Loading workspace...
    </div>
  );
}

function AdminAppShell() {
  const { loading, canAccess } = useAdminAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF9F2] text-sm font-medium text-[#5B6960]">
        Checking admin session...
      </div>
    );
  }

  if (!canAccess) {
    return <AdminLoginGate />;
  }

  return (
    <AdminLayout>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<OverviewPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/subscriptions" element={<SubscriptionsPromosPage />} />
          <Route path="/zones" element={<ZonesSlotsPage />} />
          <Route path="/media" element={<MediaStoragePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </AdminLayout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AdminAuthProvider>
        <AdminAppShell />
      </AdminAuthProvider>
    </BrowserRouter>
  );
}

