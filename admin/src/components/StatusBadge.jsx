import { ORDER_STATUS_META, PAYMENT_STATUS_META } from "@/lib/format";

export function OrderStatusBadge({ status }) {
  const meta = ORDER_STATUS_META[status] || {
    label: status || "Unknown",
    tone: "bg-slate-100 text-slate-700 border-slate-200",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.tone}`}
    >
      {meta.label}
    </span>
  );
}

export function PaymentStatusBadge({ status }) {
  const meta = PAYMENT_STATUS_META[status] || {
    label: status || "Pending",
    tone: "bg-slate-100 text-slate-700 border-slate-200",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.tone}`}
    >
      {meta.label}
    </span>
  );
}

