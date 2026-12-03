import { useCallback, useState } from "react";
import { AlertCircle, CheckCircle2, Plus, Trash2, X } from "lucide-react";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { useAdminQuery } from "@/hooks/useAdminQuery";
import { formatINR } from "@/lib/format";
import {
  deleteDeliverySlot,
  deleteLocation,
  listZonesAndSlots,
  saveDeliverySlot,
  saveLocation,
} from "@/services/adminService";

const EMPTY_ZONES = { locations: [], slots: [] };

export default function ZonesSlotsPage() {
  const { demoMode } = useAdminAuth();
  const fetcher = useCallback(() => listZonesAndSlots(demoMode), [demoMode]);
  const { data: zoneData, loading, error, setError, reload: load } = useAdminQuery(
    fetcher,
    EMPTY_ZONES
  );

  const locations = zoneData.locations;
  const slots = zoneData.slots;

  const [editingLoc, setEditingLoc] = useState(null);
  const [editingSlot, setEditingSlot] = useState(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");

  async function handleSaveLoc(e) {
    e.preventDefault();
    if (!editingLoc) return;
    setSaving(true);
    setError("");
    try {
      await saveLocation(
        {
          ...editingLoc,
          pincode: editingLoc.pincode.trim(),
          min_order_free_delivery: Number(editingLoc.min_order_free_delivery || 499),
          standard_delivery_fee: Number(editingLoc.standard_delivery_fee || 39),
        },
        demoMode
      );
      setToast(`Saved pincode ${editingLoc.pincode}`);
      setEditingLoc(null);
      await load();
    } catch (err) {
      setError(err.message || "Failed to save pincode.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteLoc(pincode) {
    if (!window.confirm(`Remove pincode ${pincode}?`)) return;
    try {
      await deleteLocation(pincode, demoMode);
      setToast(`Removed pincode ${pincode}`);
      await load();
    } catch (err) {
      setError(err.message || "Delete failed.");
    }
  }

  async function handleSaveSlot(e) {
    e.preventDefault();
    if (!editingSlot) return;
    setSaving(true);
    setError("");
    try {
      await saveDeliverySlot(
        {
          ...editingSlot,
          fee: Number(editingSlot.fee || 0),
          sort_order: Number(editingSlot.sort_order || 0),
        },
        demoMode
      );
      setToast(`Saved delivery slot "${editingSlot.time_range}"`);
      setEditingSlot(null);
      await load();
    } catch (err) {
      setError(err.message || "Failed to save slot.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteSlot(slotId) {
    if (!window.confirm("Remove this delivery slot?")) return;
    try {
      await deleteDeliverySlot(slotId, demoMode);
      setToast("Removed delivery slot");
      await load();
    } catch (err) {
      setError(err.message || "Delete failed.");
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-[#193825] sm:text-3xl">
          Hyderabad Zones &amp; Dispatch Slots
        </h1>
        <p className="mt-1 text-sm text-[#5B6960]">
          Configure serviceable pincodes, free-delivery minimums, and chilled van time windows.
        </p>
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

      {/* Pincodes Section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-semibold text-[#193825]">
            Serviceable Pincodes ({locations.length})
          </h2>
          <button
            type="button"
            onClick={() =>
              setEditingLoc({
                pincode: "",
                area: "",
                zone: "West Hyderabad",
                delivery_eta: "Next morning 6–9 AM · Same-day evening",
                serviceable: true,
                min_order_free_delivery: 499,
                standard_delivery_fee: 39,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#244D34] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#193825]"
          >
            <Plus className="h-4 w-4" /> Add Pincode
          </button>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#E4E1D2] bg-white">
          {loading ? (
            <p className="p-6 text-sm text-[#5B6960]">Loading zones...</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-[#E4E1D2] bg-[#FAF9F2] text-xs uppercase text-[#5B6960]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Pincode</th>
                    <th className="px-4 py-3 font-semibold">Area / Zone</th>
                    <th className="px-4 py-3 font-semibold">Free Above</th>
                    <th className="px-4 py-3 font-semibold">Fee</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2F0E4]">
                  {locations.map((loc) => (
                    <tr key={loc.pincode}>
                      <td className="px-4 py-3 font-mono font-bold text-[#193825]">
                        {loc.pincode}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{loc.area}</p>
                        <p className="text-xs text-[#5B6960]">
                          {loc.zone} · {loc.delivery_eta}
                        </p>
                      </td>
                      <td className="px-4 py-3">{formatINR(loc.min_order_free_delivery)}</td>
                      <td className="px-4 py-3">{formatINR(loc.standard_delivery_fee)}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            loc.serviceable
                              ? "bg-[#E2EBD4] text-[#193825]"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {loc.serviceable ? "Active" : "Paused"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingLoc({ ...loc })}
                            className="rounded-lg border border-[#244D34] px-3 py-1 text-xs font-semibold text-[#244D34]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteLoc(loc.pincode)}
                            className="rounded-lg border border-red-200 p-1.5 text-red-700"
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
          )}
        </div>
      </section>

      {/* Delivery Slots Section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-semibold text-[#193825]">
            Delivery Windows ({slots.length})
          </h2>
          <button
            type="button"
            onClick={() =>
              setEditingSlot({
                id: `slot-${Date.now().toString(36)}`,
                day_label: "Tomorrow",
                date_label: "Morning Dispatch",
                time_range: "6:00 AM – 9:00 AM",
                tag: "Early Morning",
                available: true,
                fee: 0,
                sort_order: slots.length + 1,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#244D34] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#193825]"
          >
            <Plus className="h-4 w-4" /> Add Slot
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {slots.map((slot) => (
            <div
              key={slot.id}
              className="flex flex-col justify-between rounded-2xl border border-[#E4E1D2] bg-white p-4"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-[#F2F0E4] px-2.5 py-0.5 text-xs font-semibold">
                    {slot.tag}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      slot.available
                        ? "bg-[#E2EBD4] text-[#193825]"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {slot.available ? "Open" : "Closed"}
                  </span>
                </div>
                <p className="mt-3 font-serif text-lg font-semibold text-[#193825]">
                  {slot.day_label} · {slot.time_range}
                </p>
                <p className="text-xs text-[#5B6960]">
                  {slot.date_label} · Extra fee: {formatINR(slot.fee)}
                </p>
              </div>
              <div className="mt-4 flex justify-end gap-2 border-t border-[#F2F0E4] pt-3">
                <button
                  type="button"
                  onClick={() => setEditingSlot({ ...slot })}
                  className="rounded-lg border border-[#244D34] px-3 py-1 text-xs font-semibold text-[#244D34]"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteSlot(slot.id)}
                  className="rounded-lg border border-red-200 p-1.5 text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Edit Pincode Modal */}
      {editingLoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#E4E1D2] bg-[#FAF9F2] p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E4E1D2] pb-3">
              <h2 className="font-serif text-xl font-semibold text-[#193825]">
                Serviceable Pincode
              </h2>
              <button type="button" onClick={() => setEditingLoc(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveLoc} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                    Pincode (6 digits) *
                  </label>
                  <input
                    required
                    pattern="\d{6}"
                    value={editingLoc.pincode}
                    onChange={(e) => setEditingLoc({ ...editingLoc, pincode: e.target.value })}
                    placeholder="500033"
                    className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                    Zone *
                  </label>
                  <input
                    required
                    value={editingLoc.zone}
                    onChange={(e) => setEditingLoc({ ...editingLoc, zone: e.target.value })}
                    className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                  Area Name *
                </label>
                <input
                  required
                  value={editingLoc.area}
                  onChange={(e) => setEditingLoc({ ...editingLoc, area: e.target.value })}
                  className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                  Delivery ETA Label *
                </label>
                <input
                  required
                  value={editingLoc.delivery_eta}
                  onChange={(e) =>
                    setEditingLoc({ ...editingLoc, delivery_eta: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                    Free Delivery Above ₹
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={editingLoc.min_order_free_delivery}
                    onChange={(e) =>
                      setEditingLoc({
                        ...editingLoc,
                        min_order_free_delivery: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                    Standard Fee ₹
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={editingLoc.standard_delivery_fee}
                    onChange={(e) =>
                      setEditingLoc({
                        ...editingLoc,
                        standard_delivery_fee: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <label className="inline-flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={Boolean(editingLoc.serviceable)}
                  onChange={(e) =>
                    setEditingLoc({ ...editingLoc, serviceable: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#244D34]"
                />
                Deliveries enabled for this pincode
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingLoc(null)}
                  className="rounded-xl border border-[#DDD9C8] bg-white px-4 py-2 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#244D34] px-4 py-2 text-sm font-semibold text-white"
                >
                  Save Pincode
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Slot Modal */}
      {editingSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#E4E1D2] bg-[#FAF9F2] p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E4E1D2] pb-3">
              <h2 className="font-serif text-xl font-semibold text-[#193825]">
                Delivery Slot
              </h2>
              <button type="button" onClick={() => setEditingSlot(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveSlot} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                    Day
                  </label>
                  <select
                    value={editingSlot.day_label}
                    onChange={(e) =>
                      setEditingSlot({ ...editingSlot, day_label: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                  >
                    <option value="Today">Today</option>
                    <option value="Tomorrow">Tomorrow</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                    Tag
                  </label>
                  <select
                    value={editingSlot.tag}
                    onChange={(e) => setEditingSlot({ ...editingSlot, tag: e.target.value })}
                    className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                  >
                    <option value="Early Morning">Early Morning</option>
                    <option value="Mid-Day">Mid-Day</option>
                    <option value="Evening">Evening</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                  Time Window *
                </label>
                <input
                  required
                  value={editingSlot.time_range}
                  onChange={(e) =>
                    setEditingSlot({ ...editingSlot, time_range: e.target.value })
                  }
                  placeholder="6:00 AM – 9:00 AM"
                  className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                  Subtitle *
                </label>
                <input
                  required
                  value={editingSlot.date_label}
                  onChange={(e) =>
                    setEditingSlot({ ...editingSlot, date_label: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                    Slot Fee ₹
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={editingSlot.fee}
                    onChange={(e) => setEditingSlot({ ...editingSlot, fee: e.target.value })}
                    className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                    Sort Order
                  </label>
                  <input
                    required
                    type="number"
                    value={editingSlot.sort_order}
                    onChange={(e) =>
                      setEditingSlot({ ...editingSlot, sort_order: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <label className="inline-flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={Boolean(editingSlot.available)}
                  onChange={(e) =>
                    setEditingSlot({ ...editingSlot, available: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#244D34]"
                />
                Slot open for booking
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingSlot(null)}
                  className="rounded-xl border border-[#DDD9C8] bg-white px-4 py-2 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#244D34] px-4 py-2 text-sm font-semibold text-white"
                >
                  Save Slot
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

