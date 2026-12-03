import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, PackageCheck, RotateCcw } from "lucide-react";
import { orderService } from "@/services";
import { useCartStore } from "@/store/useCartStore";
import { useAuthStore } from "@/store/useAuthStore";
import { formatINR } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState } from "@/components/common/StateFeedback";
import { Skeleton } from "@/components/ui/skeleton";

const STATUS_DISPLAY = {
  confirmed: { label: "Confirmed", variant: "sage" },
  harvesting: { label: "Harvesting at Farm", variant: "sage" },
  packed: { label: "Packed at Hub", variant: "sage" },
  out_for_delivery: { label: "Out for Delivery", variant: "default" },
  delivered: { label: "Delivered", variant: "outline" },
  cancelled: { label: "Cancelled", variant: "warning" },
};

export default function OrdersPage() {
  const addItem = useCartStore((s) => s.addItem);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  useEffect(() => {
    let active = true;
    orderService
      .getOrders()
      .then((list) => {
        if (!active) return;
        setOrders(list);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Could not load order history.");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey, userId]);

  const handleReorder = (order) => {
    for (const item of order.items) {
      if (item.productId && item.variantId) {
        addItem(item.productId, item.variantId, item.quantity);
      }
    }
    openDrawer();
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E1D2] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#244D34]">
            Farm-to-Doorstep History
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-[#1B2A20]">
            Your Orders
          </h1>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link to="/shop">Shop New Harvest</Link>
        </Button>
      </div>

      <div className="mt-7 space-y-4">
        {loading ? (
          <>
            <Skeleton className="h-44 w-full rounded-3xl" />
            <Skeleton className="h-44 w-full rounded-3xl" />
          </>
        ) : error ? (
          <ErrorState message={error} onRetry={handleRetry} />
        ) : !userId ? (
          <div className="rounded-3xl border border-[#C5D8AF] bg-[#EEF2E4] p-8 text-center">
            <PackageCheck className="mx-auto h-8 w-8 text-[#244D34]" />
            <h2 className="mt-3 font-serif text-xl font-semibold text-[#1B2A20]">
              Sign in to track your orders
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-[#435247]">
              Sign in with your Hyd Organic account to view past harvests, live dispatch status, and reorder staples.
            </p>
            <Button onClick={openAuthModal} className="mt-4">
              Sign In
            </Button>
          </div>
        ) : orders.length === 0 ? (
          <EmptyState
            icon={<PackageCheck className="h-7 w-7" />}
            title="No orders placed yet"
            description="Once you place your first order, you can track morning farm picking and rider arrival right here."
            actionLabel="Browse Fresh Harvest"
            actionHref="/shop"
          />
        ) : (
          orders.map((order) => {
            const statusMeta = STATUS_DISPLAY[order.status] ?? STATUS_DISPLAY.confirmed;
            const dateStr = new Date(order.createdAt).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            });

            const safeItems = Array.isArray(order.items) ? order.items : [];
            const itemCount = safeItems.reduce((sum, i) => sum + (i.quantity ?? 1), 0);

            return (
              <div
                key={order.id}
                className="rounded-3xl border border-[#E4E1D2] bg-white p-5 transition-shadow hover:shadow-sm sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EFECE0] pb-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-serif text-lg font-semibold text-[#1B2A20]">
                        {order.orderNumber}
                      </span>
                      <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-[#5B6960]">
                      Placed on {dateStr} · Slot: {order.deliverySlot?.dayLabel ?? "Scheduled"} (
                      {order.deliverySlot?.timeRange ?? "Morning"}) · {order.address?.area ?? "Hyderabad"}
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-lg font-bold text-[#1B2A20]">
                      {formatINR(order.total ?? 0)}
                    </p>
                    <p className="text-xs text-[#5B6960]">
                      {itemCount} items
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {safeItems.slice(0, 4).map((item) => (
                      <div
                        key={`${item.productId}-${item.weightLabel}`}
                        className="flex items-center gap-2 rounded-xl border border-[#EFECE0] bg-[#FAF9F2] p-1.5 pr-3"
                      >
                        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-white">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 text-xs">
                          <p className="font-semibold text-[#1B2A20] line-clamp-1">
                            {item.name}
                          </p>
                          <p className="text-[#5B6960]">
                            {item.weightLabel} × {item.quantity}
                          </p>
                        </div>
                      </div>
                    ))}
                    {safeItems.length > 4 && (
                      <span className="text-xs font-medium text-[#5B6960]">
                        +{safeItems.length - 4} more
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleReorder(order)}
                      className="gap-1.5"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reorder
                    </Button>
                    <Button asChild size="sm" className="gap-1.5">
                      <Link to={`/orders/${order.id}`}>
                        Track Order
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

