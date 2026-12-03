import { useCallback, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, RefreshCw, Search, Truck, X } from "lucide-react";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/StatusBadge";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { useAdminQuery } from "@/hooks/useAdminQuery";
import {
  ORDER_STATUSES,
  ORDER_STATUS_META,
  formatDateTime,
  formatINR,
} from "@/lib/format";
import { listOrders, updateOrderFulfillment } from "@/services/adminService";

export default function OrdersPage() {
  const { demoMode } = useAdminAuth();
  const fetcher = useCallback(() => listOrders(demoMode), [demoMode]);
  const { data: orders, loading, error, setError, reload: load } = useAdminQuery(fetcher, []);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState(null);

  // Drawer form state
  const [editStatus, setEditStatus] = useState("confirmed");
  const [editPaymentStatus, setEditPaymentStatus] = useState("pending");
  const [editRiderName, setEditRiderName] = useState("");
  const [editRiderPhone, setEditRiderPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");

  function openOrderDrawer(order) {
    setSelectedOrder(order);
    setEditStatus(order.status);
    setEditPaymentStatus(order.payment_status || "pending");
    setEditRiderName(order.rider_name || "");
    setEditRiderPhone(order.rider_phone || "");
  }

  async function handleSaveOrder(e) {
    e.preventDefault();
    if (!selectedOrder) return;
    setSaving(true);
    setError("");
    try {
      await updateOrderFulfillment(
        {
          orderId: selectedOrder.id,
          status: editStatus,
          riderName: editRiderName,
          riderPhone: editRiderPhone,
          paymentStatus: editPaymentStatus,
        },
        demoMode
      );
      setToast(`Updated ${selectedOrder.order_number} to ${ORDER_STATUS_META[editStatus]?.label || editStatus}`);
      setSelectedOrder(null);
      await load();
    } catch (err) {
      setError(err.message || "Failed to update order.");
    } finally {
      setSaving(false);
    }
  }

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((ord) => {
      if (statusFilter !== "all" && ord.status !== statusFilter) return false;
      if (!q) return true;
      const hay = [
        ord.order_number,
        ord.address_snapshot?.recipient_name,
        ord.address_snapshot?.area,
        ord.address_snapshot?.pincode,
        ord.rider_name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [orders, search, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#193825] sm:text-3xl">
            Orders &amp; Dispatch
          </h1>
          <p className="mt-1 text-sm text-[#5B6960]">
            Track Hyderabad harvest allocations, assign delivery riders, and sync customer timelines.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-[#DDD9C8] bg-white px-4 py-2 text-sm font-semibold text-[#1B2A20] hover:bg-[#F2F0E4]"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {toast && (
        <div className="flex items-center justify-between rounded-xl border border-[#C6D8AE] bg-[#E2EBD4] px-4 py-3 text-sm font-medium text-[#193825]">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {toast}
          </span>
          <button type="button" onClick={() => setToast("")} aria-label="Dismiss">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E4E1D2] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B6960]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, customer, area, pincode, or rider..."
            className="w-full rounded-xl border border-[#DDD9C8] bg-[#FAF9F2] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#244D34] focus:bg-white"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {["all", ...ORDER_STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === st
                  ? "bg-[#244D34] text-white"
                  : "border border-[#DDD9C8] bg-[#FAF9F2] text-[#1B2A20] hover:bg-[#F2F0E4]"
              }`}
            >
              {st === "all" ? "All" : ORDER_STATUS_META[st]?.label || st}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E4E1D2] bg-white">
        {filteredOrders.length === 0 ? (
          <p className="p-8 text-center text-sm text-[#5B6960]">
            No matching orders found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-[#E4E1D2] bg-[#FAF9F2] text-xs uppercase tracking-wide text-[#5B6960]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Order</th>
                  <th className="px-4 py-3 font-semibold">Customer &amp; Slot</th>
                  <th className="px-4 py-3 font-semibold">Items</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Payment</th>
                  <th className="px-4 py-3 font-semibold">Rider</th>
                  <th className="px-4 py-3 text-right font-semibold">Total</th>
                  <th className="px-4 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F0E4]">
                {filteredOrders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-[#FAF9F2]/60">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#193825]">{ord.order_number}</p>
                      <p className="text-xs text-[#5B6960]">{formatDateTime(ord.created_at)}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium">
                        {ord.address_snapshot?.recipient_name || "Customer"}
                      </p>
                      <p className="text-xs text-[#5B6960]">
                        {ord.address_snapshot?.area} ({ord.address_snapshot?.pincode}) ·{" "}
                        {ord.delivery_slot_snapshot?.day_label} {ord.delivery_slot_snapshot?.time_range}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#5B6960]">
                      {(ord.order_items || []).length} items
                    </td>
                    <td className="px-4 py-3.5">
                      <OrderStatusBadge status={ord.status} />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col gap-1">
                        <span className="text-xs font-semibold uppercase text-[#5B6960]">
                          {ord.payment_method}
                        </span>
                        <PaymentStatusBadge status={ord.payment_status} />
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-medium text-[#1B2A20]">
                        {ord.rider_name || "Unassigned"}
                      </p>
                      {ord.rider_phone && (
                        <p className="text-[#5B6960]">{ord.rider_phone}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold">
                      {formatINR(ord.total)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openOrderDrawer(ord)}
                        className="rounded-lg border border-[#244D34] px-3 py-1.5 text-xs font-semibold text-[#244D34] transition hover:bg-[#244D34] hover:text-white"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Fulfillment Drawer Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/45">
          <div className="flex h-full w-full max-w-xl flex-col overflow-y-auto bg-[#FAF9F2] p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-[#E4E1D2] pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6960]">
                  Dispatch Controls
                </p>
                <h2 className="font-serif text-2xl font-semibold text-[#193825]">
                  {selectedOrder.order_number}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg border border-[#DDD9C8] bg-white p-1.5 text-[#1B2A20]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveOrder} className="mt-5 space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase text-[#5B6960]">
                    Fulfillment Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm outline-none focus:border-[#244D34]"
                  >
                    {ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {ORDER_STATUS_META[st]?.label || st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase text-[#5B6960]">
                    Payment Status
                  </label>
                  <select
                    value={editPaymentStatus}
                    onChange={(e) => setEditPaymentStatus(e.target.value)}
                    className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm outline-none focus:border-[#244D34]"
                  >
                    <option value="pending">Pending</option>
                    <option value="paid">Paid</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase text-[#5B6960]">
                    Rider Name
                  </label>
                  <input
                    type="text"
                    value={editRiderName}
                    onChange={(e) => setEditRiderName(e.target.value)}
                    placeholder="e.g. Ramesh Yadav"
                    className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm outline-none focus:border-[#244D34]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase text-[#5B6960]">
                    Rider Phone
                  </label>
                  <input
                    type="text"
                    value={editRiderPhone}
                    onChange={(e) => setEditRiderPhone(e.target.value)}
                    placeholder="+91 98490 XXXXX"
                    className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm outline-none focus:border-[#244D34]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#244D34] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#193825] disabled:opacity-50"
              >
                <Truck className="h-4 w-4" />
                {saving ? "Saving Dispatch Update..." : "Save Order & Timeline"}
              </button>
            </form>

            {/* Delivery Address & Items */}
            <div className="mt-6 space-y-4">
              <div className="rounded-xl border border-[#E4E1D2] bg-white p-4 text-sm">
                <p className="text-xs font-semibold uppercase text-[#5B6960]">Delivery Address</p>
                <p className="mt-1 font-semibold text-[#193825]">
                  {selectedOrder.address_snapshot?.recipient_name} ·{" "}
                  {selectedOrder.address_snapshot?.phone}
                </p>
                <p className="mt-0.5 text-xs text-[#5B6960]">
                  {selectedOrder.address_snapshot?.flat_door},{" "}
                  {selectedOrder.address_snapshot?.street_colony},{" "}
                  {selectedOrder.address_snapshot?.area} -{" "}
                  {selectedOrder.address_snapshot?.pincode}
                </p>
              </div>

              <div className="rounded-xl border border-[#E4E1D2] bg-white p-4 text-sm">
                <p className="mb-2 text-xs font-semibold uppercase text-[#5B6960]">
                  Order Items
                </p>
                <ul className="divide-y divide-[#F2F0E4]">
                  {(selectedOrder.order_items || []).map((item) => (
                    <li key={item.id} className="flex items-center justify-between py-2">
                      <div>
                        <p className="font-medium text-[#1B2A20]">{item.name}</p>
                        <p className="text-xs text-[#5B6960]">
                          {item.weight_label} × {item.quantity}
                        </p>
                      </div>
                      <span className="font-semibold">
                        {formatINR(item.unit_price * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 space-y-1 border-t border-[#E4E1D2] pt-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#5B6960]">Subtotal</span>
                    <span>{formatINR(selectedOrder.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5B6960]">
                      Promo ({selectedOrder.promo_code || "None"})
                    </span>
                    <span>-{formatINR(selectedOrder.promo_discount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5B6960]">Delivery Fee</span>
                    <span>{formatINR(selectedOrder.delivery_fee)}</span>
                  </div>
                  <div className="flex justify-between pt-1 text-sm font-bold text-[#193825]">
                    <span>Total</span>
                    <span>{formatINR(selectedOrder.total)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

