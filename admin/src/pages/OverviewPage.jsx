import { useCallback } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  IndianRupee,
  MapPin,
  Package,
  RefreshCw,
  ShoppingBag,
} from "lucide-react";
import { OrderStatusBadge } from "@/components/StatusBadge";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { useAdminQuery } from "@/hooks/useAdminQuery";
import { ORDER_STATUS_META, formatDateTime, formatINR } from "@/lib/format";
import { fetchDashboardSnapshot } from "@/services/adminService";

const EMPTY_SNAPSHOT = {
  orders: [],
  products: [],
  categories: [],
  userSubscriptions: [],
  locations: [],
};

export default function OverviewPage() {
  const { demoMode } = useAdminAuth();
  const fetcher = useCallback(() => fetchDashboardSnapshot(demoMode), [demoMode]);
  const { data: snapshot, loading, error, reload: load } = useAdminQuery(
    fetcher,
    EMPTY_SNAPSHOT
  );

  const activeOrders = snapshot.orders.filter(
    (o) => !["delivered", "cancelled"].includes(o.status)
  );
  const revenue = snapshot.orders
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + Number(o.total || 0), 0);

  const allVariants = snapshot.products.flatMap((p) =>
    (p.product_variants || []).map((v) => ({
      ...v,
      productName: p.name,
      categorySlug: p.category_slug,
    }))
  );
  const lowStockVariants = allVariants.filter(
    (v) => !v.in_stock || Number(v.stock_qty ?? 0) <= 15
  );
  const activeSubs = snapshot.userSubscriptions.filter((s) => s.status === "active");
  const activeZones = snapshot.locations.filter((l) => l.serviceable);

  const pipelineCounts = ["confirmed", "harvesting", "packed", "out_for_delivery", "delivered"].map(
    (status) => ({
      status,
      label: ORDER_STATUS_META[status].label,
      count: snapshot.orders.filter((o) => o.status === status).length,
    })
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#193825] sm:text-3xl">
            Operations Overview
          </h1>
          <p className="mt-1 text-sm text-[#5B6960]">
            Real-time snapshot across Hyderabad orders, harvest stock, and crate subscriptions.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-[#DDD9C8] bg-white px-4 py-2 text-sm font-semibold text-[#1B2A20] transition hover:bg-[#F2F0E4]"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-[#E4E1D2] bg-white p-5">
          <div className="flex items-center justify-between text-[#5B6960]">
            <span className="text-xs font-semibold uppercase tracking-wider">Gross Order Value</span>
            <IndianRupee className="h-4 w-4 text-[#244D34]" />
          </div>
          <p className="mt-3 font-serif text-3xl font-semibold text-[#193825]">
            {formatINR(revenue)}
          </p>
          <p className="mt-1 text-xs text-[#5B6960]">
            Across {snapshot.orders.filter((o) => o.status !== "cancelled").length} non-cancelled orders
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E1D2] bg-white p-5">
          <div className="flex items-center justify-between text-[#5B6960]">
            <span className="text-xs font-semibold uppercase tracking-wider">Active Dispatch</span>
            <ShoppingBag className="h-4 w-4 text-[#244D34]" />
          </div>
          <p className="mt-3 font-serif text-3xl font-semibold text-[#193825]">
            {activeOrders.length}
          </p>
          <p className="mt-1 text-xs text-[#5B6960]">Orders awaiting harvest or delivery</p>
        </div>

        <div className="rounded-2xl border border-[#E4E1D2] bg-white p-5">
          <div className="flex items-center justify-between text-[#5B6960]">
            <span className="text-xs font-semibold uppercase tracking-wider">Catalog SKUs</span>
            <Package className="h-4 w-4 text-[#244D34]" />
          </div>
          <p className="mt-3 font-serif text-3xl font-semibold text-[#193825]">
            {snapshot.products.length}
          </p>
          <p className="mt-1 text-xs text-[#5B6960]">
            {allVariants.length} pack variants · {lowStockVariants.length} low/out of stock
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E1D2] bg-white p-5">
          <div className="flex items-center justify-between text-[#5B6960]">
            <span className="text-xs font-semibold uppercase tracking-wider">Active Crates &amp; Zones</span>
            <CalendarClock className="h-4 w-4 text-[#244D34]" />
          </div>
          <p className="mt-3 font-serif text-3xl font-semibold text-[#193825]">
            {activeSubs.length}
          </p>
          <p className="mt-1 flex items-center gap-1 text-xs text-[#5B6960]">
            <MapPin className="h-3.5 w-3.5" />
            {activeZones.length} active Hyderabad pincodes
          </p>
        </div>
      </div>

      {/* Fulfillment Pipeline */}
      <div className="rounded-2xl border border-[#E4E1D2] bg-white p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-lg font-semibold text-[#193825]">
            Fulfillment Pipeline
          </h2>
          <Link
            to="/orders"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#244D34] hover:underline"
          >
            Manage Orders <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {pipelineCounts.map((item) => (
            <div
              key={item.status}
              className="rounded-xl border border-[#E4E1D2] bg-[#FAF9F2] px-4 py-3"
            >
              <p className="text-xs font-medium text-[#5B6960]">{item.label}</p>
              <p className="mt-1 font-serif text-2xl font-semibold text-[#193825]">
                {item.count}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Two-Column Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#E4E1D2] bg-white p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-lg font-semibold text-[#193825]">Recent Orders</h2>
            <Link
              to="/orders"
              className="text-xs font-semibold text-[#244D34] hover:underline"
            >
              View All
            </Link>
          </div>
          {snapshot.orders.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#5B6960]">No orders placed yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E4E1D2] text-xs uppercase tracking-wide text-[#5B6960]">
                    <th className="pb-2.5 font-semibold">Order</th>
                    <th className="pb-2.5 font-semibold">Recipient / Area</th>
                    <th className="pb-2.5 font-semibold">Status</th>
                    <th className="pb-2.5 text-right font-semibold">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2F0E4]">
                  {snapshot.orders.slice(0, 6).map((ord) => (
                    <tr key={ord.id}>
                      <td className="py-3 pr-3">
                        <p className="font-semibold text-[#193825]">{ord.order_number}</p>
                        <p className="text-xs text-[#5B6960]">{formatDateTime(ord.created_at)}</p>
                      </td>
                      <td className="py-3 pr-3">
                        <p className="font-medium">
                          {ord.address_snapshot?.recipient_name || "Customer"}
                        </p>
                        <p className="text-xs text-[#5B6960]">
                          {ord.address_snapshot?.area} ({ord.address_snapshot?.pincode})
                        </p>
                      </td>
                      <td className="py-3 pr-3">
                        <OrderStatusBadge status={ord.status} />
                      </td>
                      <td className="py-3 text-right font-semibold">{formatINR(ord.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#E4E1D2] bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-lg font-semibold text-[#193825]">Stock Watchlist</h2>
            <Link
              to="/products"
              className="text-xs font-semibold text-[#244D34] hover:underline"
            >
              Inventory
            </Link>
          </div>
          {lowStockVariants.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#5B6960]">
              All variants are well stocked (&gt; 15 units).
            </p>
          ) : (
            <ul className="space-y-2.5">
              {lowStockVariants.slice(0, 8).map((v) => (
                <li
                  key={v.id}
                  className="flex items-center justify-between rounded-xl border border-[#E4E1D2] bg-[#FAF9F2] px-3.5 py-2.5 text-sm"
                >
                  <div className="min-w-0 pr-2">
                    <p className="truncate font-semibold text-[#193825]">{v.productName}</p>
                    <p className="text-xs text-[#5B6960]">
                      {v.weight_label} · {v.sku}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      !v.in_stock || v.stock_qty === 0
                        ? "bg-red-100 text-red-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {!v.in_stock || v.stock_qty === 0 ? "Out" : `${v.stock_qty} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

