import { useCallback, useState } from "react";
import { AlertCircle, CheckCircle2, Plus, Trash2, X } from "lucide-react";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { useAdminQuery } from "@/hooks/useAdminQuery";
import { formatDate, formatINR } from "@/lib/format";
import {
  deletePromoCode,
  listSubscriptionsAndPromos,
  savePromoCode,
  saveSubscriptionPlan,
  updateUserSubscriptionStatus,
} from "@/services/adminService";

const EMPTY_SUB_DATA = { userSubscriptions: [], plans: [], promos: [] };

export default function SubscriptionsPromosPage() {
  const { demoMode } = useAdminAuth();
  const [tab, setTab] = useState("subscriptions");
  const fetcher = useCallback(() => listSubscriptionsAndPromos(demoMode), [demoMode]);
  const { data: subData, loading, error, setError, reload: load } = useAdminQuery(
    fetcher,
    EMPTY_SUB_DATA
  );

  const userSubscriptions = subData.userSubscriptions;
  const plans = subData.plans;
  const promos = subData.promos;

  const [toast, setToast] = useState("");
  const [editingPlan, setEditingPlan] = useState(null);
  const [editingPromo, setEditingPromo] = useState(null);
  const [saving, setSaving] = useState(false);

  async function handleSubStatus(subId, nextStatus) {
    setError("");
    try {
      await updateUserSubscriptionStatus(subId, nextStatus, demoMode);
      setToast(`Subscription updated to ${nextStatus}`);
      await load();
    } catch (err) {
      setError(err.message || "Update failed.");
    }
  }

  async function handleSavePlan(e) {
    e.preventDefault();
    if (!editingPlan) return;
    setSaving(true);
    setError("");
    try {
      await saveSubscriptionPlan(
        {
          ...editingPlan,
          weekly_price: Number(editingPlan.weekly_price),
          biweekly_price: Number(editingPlan.biweekly_price),
          mrp: Number(editingPlan.mrp),
        },
        demoMode
      );
      setToast(`Saved plan "${editingPlan.name}"`);
      setEditingPlan(null);
      await load();
    } catch (err) {
      setError(err.message || "Failed to save plan.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSavePromo(e) {
    e.preventDefault();
    if (!editingPromo) return;
    setSaving(true);
    setError("");
    try {
      await savePromoCode(
        {
          ...editingPromo,
          code: editingPromo.code.trim().toUpperCase(),
          value: Number(editingPromo.value),
          min_order: Number(editingPromo.min_order || 0),
          max_discount: editingPromo.max_discount ? Number(editingPromo.max_discount) : null,
          expires_at: editingPromo.expires_at || null,
        },
        demoMode
      );
      setToast(`Saved promo code ${editingPromo.code.toUpperCase()}`);
      setEditingPromo(null);
      await load();
    } catch (err) {
      setError(err.message || "Failed to save promo code.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeletePromo(code) {
    if (!window.confirm(`Delete promo code "${code}"?`)) return;
    try {
      await deletePromoCode(code, demoMode);
      setToast(`Deleted promo ${code}`);
      await load();
    } catch (err) {
      setError(err.message || "Delete failed.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#193825] sm:text-3xl">
            Weekly Crates &amp; Promo Codes
          </h1>
          <p className="mt-1 text-sm text-[#5B6960]">
            Control active customer vegetable boxes, crate tier pricing, and checkout coupons.
          </p>
        </div>
        {tab === "promos" && (
          <button
            type="button"
            onClick={() =>
              setEditingPromo({
                code: "",
                description: "",
                discount_type: "percent",
                value: 10,
                min_order: 499,
                max_discount: 150,
                is_active: true,
                expires_at: null,
              })
            }
            className="inline-flex items-center gap-2 rounded-xl bg-[#244D34] px-4 py-2 text-sm font-semibold text-white hover:bg-[#193825]"
          >
            <Plus className="h-4 w-4" />
            New Promo Code
          </button>
        )}
      </div>

      {toast && (
        <div className="flex items-center justify-between rounded-xl border border-[#C6D8AE] bg-[#E2EBD4] px-4 py-3 text-sm font-medium text-[#193825]">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {toast}
          </span>
          <button type="button" onClick={() => setToast("")}>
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

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E4E1D2] pb-3">
        {[
          ["subscriptions", `Customer Crates (${userSubscriptions.length})`],
          ["plans", `Box Plans (${plans.length})`],
          ["promos", `Promo Codes (${promos.length})`],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
              tab === key
                ? "bg-[#244D34] text-white"
                : "border border-[#DDD9C8] bg-white text-[#1B2A20] hover:bg-[#F2F0E4]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-[#5B6960]">Loading data...</p>
      ) : tab === "subscriptions" ? (
        <div className="overflow-hidden rounded-2xl border border-[#E4E1D2] bg-white">
          {userSubscriptions.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#5B6960]">
              No active customer subscriptions yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-left text-sm">
                <thead className="border-b border-[#E4E1D2] bg-[#FAF9F2] text-xs uppercase text-[#5B6960]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Crate Plan</th>
                    <th className="px-4 py-3 font-semibold">Schedule</th>
                    <th className="px-4 py-3 font-semibold">Location &amp; Exclusions</th>
                    <th className="px-4 py-3 font-semibold">Next Delivery</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2F0E4]">
                  {userSubscriptions.map((sub) => (
                    <tr key={sub.id}>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#193825]">{sub.plan_name}</p>
                        <p className="text-xs text-[#5B6960]">
                          {formatINR(sub.price_per_delivery)} / delivery
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <p className="font-medium capitalize">
                          {sub.frequency} · {sub.delivery_day}
                        </p>
                        <p className="text-[#5B6960]">{sub.delivery_slot_label}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <p className="font-medium">
                          {sub.address_label} ({sub.pincode})
                        </p>
                        <p className="text-[#5B6960]">
                          Skip:{" "}
                          {sub.excluded_items?.length ? sub.excluded_items.join(", ") : "None"}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium">
                        {formatDate(sub.next_delivery_date)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            sub.status === "active"
                              ? "bg-[#E2EBD4] text-[#193825]"
                              : sub.status === "paused"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-red-100 text-red-800"
                          }`}
                        >
                          {sub.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <select
                          value={sub.status}
                          onChange={(e) => handleSubStatus(sub.id, e.target.value)}
                          className="rounded-lg border border-[#DDD9C8] bg-[#FAF9F2] px-2.5 py-1 text-xs font-semibold"
                        >
                          <option value="active">Active</option>
                          <option value="paused">Paused</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : tab === "plans" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className="flex flex-col justify-between rounded-2xl border border-[#E4E1D2] bg-white p-5"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase text-[#5B6960]">
                    {plan.weight_estimate}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      plan.is_active
                        ? "bg-[#E2EBD4] text-[#193825]"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {plan.is_active ? "Active" : "Hidden"}
                  </span>
                </div>
                <h3 className="mt-2 font-serif text-xl font-semibold text-[#193825]">
                  {plan.name}
                </h3>
                <p className="text-xs text-[#5B6960]">{plan.subtitle}</p>
                <div className="mt-4 space-y-1 text-sm">
                  <p>
                    Weekly: <strong>{formatINR(plan.weekly_price)}</strong>
                  </p>
                  <p>
                    Bi-weekly: <strong>{formatINR(plan.biweekly_price)}</strong>
                  </p>
                  <p className="text-xs text-[#5B6960]">MRP: {formatINR(plan.mrp)}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setEditingPlan({ ...plan })}
                className="mt-4 w-full rounded-xl border border-[#244D34] py-2 text-xs font-semibold text-[#244D34] hover:bg-[#244D34] hover:text-white"
              >
                Edit Pricing &amp; Details
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[#E4E1D2] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[660px] text-left text-sm">
              <thead className="border-b border-[#E4E1D2] bg-[#FAF9F2] text-xs uppercase text-[#5B6960]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Code</th>
                  <th className="px-4 py-3 font-semibold">Discount</th>
                  <th className="px-4 py-3 font-semibold">Min Order</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F0E4]">
                {promos.map((promo) => (
                  <tr key={promo.code}>
                    <td className="px-4 py-3.5">
                      <p className="font-mono font-bold text-[#193825]">{promo.code}</p>
                      <p className="text-xs text-[#5B6960]">{promo.description}</p>
                    </td>
                    <td className="px-4 py-3.5 text-sm font-medium">
                      {promo.discount_type === "percent"
                        ? `${promo.value}% (Max ${formatINR(promo.max_discount || 0)})`
                        : formatINR(promo.value)}
                    </td>
                    <td className="px-4 py-3.5 text-sm">{formatINR(promo.min_order)}</td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          promo.is_active
                            ? "bg-[#E2EBD4] text-[#193825]"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {promo.is_active ? "Active" : "Paused"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingPromo({ ...promo })}
                          className="rounded-lg border border-[#244D34] px-3 py-1 text-xs font-semibold text-[#244D34] hover:bg-[#244D34] hover:text-white"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePromo(promo.code)}
                          className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Edit Plan Modal */}
      {editingPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#E4E1D2] bg-[#FAF9F2] p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E4E1D2] pb-3">
              <h2 className="font-serif text-xl font-semibold text-[#193825]">
                Edit {editingPlan.name}
              </h2>
              <button type="button" onClick={() => setEditingPlan(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSavePlan} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                  Plan Name
                </label>
                <input
                  required
                  value={editingPlan.name}
                  onChange={(e) => setEditingPlan({ ...editingPlan, name: e.target.value })}
                  className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                    Weekly ₹
                  </label>
                  <input
                    required
                    type="number"
                    value={editingPlan.weekly_price}
                    onChange={(e) =>
                      setEditingPlan({ ...editingPlan, weekly_price: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                    Biweekly ₹
                  </label>
                  <input
                    required
                    type="number"
                    value={editingPlan.biweekly_price}
                    onChange={(e) =>
                      setEditingPlan({ ...editingPlan, biweekly_price: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                    MRP ₹
                  </label>
                  <input
                    required
                    type="number"
                    value={editingPlan.mrp}
                    onChange={(e) => setEditingPlan({ ...editingPlan, mrp: e.target.value })}
                    className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <label className="inline-flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={Boolean(editingPlan.is_active)}
                  onChange={(e) =>
                    setEditingPlan({ ...editingPlan, is_active: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#244D34]"
                />
                Plan active in storefront
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPlan(null)}
                  className="rounded-xl border border-[#DDD9C8] bg-white px-4 py-2 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#244D34] px-4 py-2 text-sm font-semibold text-white"
                >
                  Save Plan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Promo Modal */}
      {editingPromo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#E4E1D2] bg-[#FAF9F2] p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E4E1D2] pb-3">
              <h2 className="font-serif text-xl font-semibold text-[#193825]">
                Promo Code
              </h2>
              <button type="button" onClick={() => setEditingPromo(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSavePromo} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                  Code *
                </label>
                <input
                  required
                  value={editingPromo.code}
                  onChange={(e) =>
                    setEditingPromo({ ...editingPromo, code: e.target.value.toUpperCase() })
                  }
                  placeholder="HYDFRESH15"
                  className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 font-mono text-sm uppercase"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                  Description *
                </label>
                <input
                  required
                  value={editingPromo.description}
                  onChange={(e) =>
                    setEditingPromo({ ...editingPromo, description: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                    Type
                  </label>
                  <select
                    value={editingPromo.discount_type}
                    onChange={(e) =>
                      setEditingPromo({ ...editingPromo, discount_type: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                  >
                    <option value="percent">Percent (%)</option>
                    <option value="flat">Flat (₹)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                    Value
                  </label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={editingPromo.value}
                    onChange={(e) => setEditingPromo({ ...editingPromo, value: e.target.value })}
                    className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                    Min Order (₹)
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={editingPromo.min_order}
                    onChange={(e) =>
                      setEditingPromo({ ...editingPromo, min_order: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                    Max Cap (₹)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={editingPromo.max_discount ?? ""}
                    onChange={(e) =>
                      setEditingPromo({ ...editingPromo, max_discount: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <label className="inline-flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={Boolean(editingPromo.is_active)}
                  onChange={(e) =>
                    setEditingPromo({ ...editingPromo, is_active: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#244D34]"
                />
                Promo code enabled at checkout
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPromo(null)}
                  className="rounded-xl border border-[#DDD9C8] bg-white px-4 py-2 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#244D34] px-4 py-2 text-sm font-semibold text-white"
                >
                  Save Promo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

