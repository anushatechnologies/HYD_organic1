export function formatINR(amount) {
  const num = Number(amount ?? 0);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(num) ? num : 0);
}

export function formatDateTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export const ORDER_STATUSES = [
  "confirmed",
  "harvesting",
  "packed",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

export const ORDER_STATUS_META = {
  confirmed: {
    label: "Confirmed",
    tone: "bg-sky-50 text-sky-800 border-sky-200",
  },
  harvesting: {
    label: "Harvesting",
    tone: "bg-amber-50 text-amber-800 border-amber-200",
  },
  packed: {
    label: "Packed",
    tone: "bg-indigo-50 text-indigo-800 border-indigo-200",
  },
  out_for_delivery: {
    label: "Out for Delivery",
    tone: "bg-purple-50 text-purple-800 border-purple-200",
  },
  delivered: {
    label: "Delivered",
    tone: "bg-[#E2EBD4] text-[#193825] border-[#C6D8AE]",
  },
  cancelled: {
    label: "Cancelled",
    tone: "bg-red-50 text-red-800 border-red-200",
  },
};

export const PAYMENT_STATUS_META = {
  pending: { label: "Pending", tone: "bg-amber-50 text-amber-800 border-amber-200" },
  paid: { label: "Paid", tone: "bg-[#E2EBD4] text-[#193825] border-[#C6D8AE]" },
  refunded: { label: "Refunded", tone: "bg-slate-100 text-slate-700 border-slate-200" },
};

