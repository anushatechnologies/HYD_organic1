"use client";

import { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  FastForward,
  MapPin,
  Phone,
  RotateCcw,
  Truck,
  XCircle,
} from "lucide-react";
import { PRODUCTS } from "@/data/products";
import { orderService } from "@/services";
import { useCartStore } from "@/store/useCartStore";
import { formatINR } from "@/lib/utils";
import { Order } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState } from "@/components/common/StateFeedback";
import { Skeleton } from "@/components/ui/skeleton";

function OrderDetailInner() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const justPlaced = searchParams.get("placed") === "1";

  const addItem = useCartStore((s) => s.addItem);
  const openDrawer = useCartStore((s) => s.openDrawer);

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  useEffect(() => {
    if (!params.id) return;
    let active = true;
    orderService
      .getOrderById(params.id)
      .then((found) => {
        if (!active) return;
        setOrder(found ?? null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Could not load order tracking.");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [params.id, reloadKey]);

  const handleAdvanceStatus = async () => {
    if (!order) return;
    setUpdating(true);
    try {
      const updated = await orderService.advanceOrderStatus(order.id);
      setOrder(updated);
    } finally {
      setUpdating(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!order) return;
    setUpdating(true);
    try {
      const updated = await orderService.cancelOrder(order.id);
      setOrder(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cannot cancel order.");
    } finally {
      setUpdating(false);
    }
  };

  const handleReorder = () => {
    if (!order) return;
    for (const item of order.items) {
      const product = PRODUCTS.find((p) => p.id === item.productId);
      if (!product) continue;
      const variant =
        product.variants.find((v) => v.weightLabel === item.weightLabel) ??
        product.variants[0];
      if (variant) {
        addItem(product.id, variant.id, item.quantity);
      }
    }
    openDrawer();
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="mt-4 h-72 w-full rounded-3xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <ErrorState message={error} onRetry={handleRetry} />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <EmptyState
          title="Order not found"
          description="We couldn't locate that order number in your local Hyderabad order history."
          actionLabel="View All Orders"
          actionHref="/orders"
        />
      </div>
    );
  }

  const isActive = order.status !== "delivered" && order.status !== "cancelled";

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/orders"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-[#435247] hover:text-[#244D34]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to All Orders
      </Link>

      {justPlaced && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-[#C5D8AF] bg-[#E2EBD4] p-4 text-sm text-[#193825]">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#244D34]" />
          <div>
            <p className="font-semibold">
              Order {order.orderNumber} confirmed!
            </p>
            <p className="mt-0.5 text-xs">
              Scheduled for {order.deliverySlot.dayLabel} ({order.deliverySlot.timeRange}) in{" "}
              {order.address.area}.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Live Tracking Timeline */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-3xl border border-[#E4E1D2] bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EFECE0] pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6960]">
                  Order Tracking
                </p>
                <h1 className="mt-0.5 font-serif text-2xl font-semibold text-[#1B2A20]">
                  {order.orderNumber}
                </h1>
              </div>
              <Badge
                variant={
                  order.status === "cancelled"
                    ? "warning"
                    : order.status === "out_for_delivery"
                    ? "default"
                    : "sage"
                }
              >
                {order.status.replace(/_/g, " ").toUpperCase()}
              </Badge>
            </div>

            {order.status === "cancelled" ? (
              <div className="mt-5 flex items-center gap-3 rounded-2xl bg-[#FDF5F4] p-4 text-sm text-[#962E22]">
                <XCircle className="h-5 w-5 shrink-0" />
                <span>This order was cancelled before final delivery.</span>
              </div>
            ) : (
              <ol className="mt-6 space-y-5">
                {order.timeline.map((step, index) => {
                  const isLast = index === order.timeline.length - 1;
                  return (
                    <li key={step.status} className="relative flex gap-4">
                      {!isLast && (
                        <span
                          className={`absolute left-[13px] top-7 h-[calc(100%-0.5rem)] w-0.5 ${
                            step.completed ? "bg-[#244D34]" : "bg-[#E4E1D2]"
                          }`}
                        />
                      )}
                      <span
                        className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 ${
                          step.completed
                            ? "border-[#244D34] bg-[#244D34] text-[#FAF9F2]"
                            : "border-[#DDD9C8] bg-white text-[#7B877E]"
                        }`}
                      >
                        {step.completed ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          <Clock className="h-3.5 w-3.5" />
                        )}
                      </span>
                      <div className="flex-1 pb-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p
                            className={`text-sm font-semibold ${
                              step.completed ? "text-[#1B2A20]" : "text-[#7B877E]"
                            }`}
                          >
                            {step.title}
                          </p>
                          {step.timestamp && (
                            <span className="text-xs font-medium text-[#244D34]">
                              {step.timestamp}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs leading-relaxed text-[#5B6960]">
                          {step.description}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}

            {/* Demo Simulation & Actions */}
            <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-[#EFECE0] pt-4">
              {isActive && (
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={updating}
                  onClick={handleAdvanceStatus}
                  className="gap-1.5"
                >
                  <FastForward className="h-3.5 w-3.5" />
                  Simulate Next Stage
                </Button>
              )}
              <Button size="sm" variant="outline" onClick={handleReorder} className="gap-1.5">
                <RotateCcw className="h-3.5 w-3.5" />
                Reorder Items
              </Button>
              {isActive && (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={updating}
                  onClick={handleCancelOrder}
                  className="text-[#B43C2E] hover:bg-[#FDF5F4]"
                >
                  Cancel Order
                </Button>
              )}
            </div>
          </div>

          {/* Rider & Delivery Slot */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#E4E1D2] bg-white p-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5B6960]">
                <MapPin className="h-3.5 w-3.5 text-[#244D34]" />
                Delivery Address
              </p>
              <p className="mt-2 text-sm font-semibold text-[#1B2A20]">
                {order.address.recipientName} ({order.address.label})
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#5B6960]">
                {order.address.flatDoor}, {order.address.streetColony}, {order.address.area} –{" "}
                {order.address.pincode}
              </p>
            </div>

            <div className="rounded-2xl border border-[#E4E1D2] bg-white p-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5B6960]">
                <Truck className="h-3.5 w-3.5 text-[#244D34]" />
                Slot &amp; Rider
              </p>
              <p className="mt-2 text-sm font-semibold text-[#1B2A20]">
                {order.deliverySlot.dayLabel} · {order.deliverySlot.timeRange}
              </p>
              {order.riderName && (
                <p className="mt-1 flex items-center gap-1.5 text-xs text-[#435247]">
                  <Phone className="h-3 w-3 text-[#244D34]" />
                  {order.riderName}
                  {order.riderPhone ? ` (${order.riderPhone})` : ""}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Receipt Column */}
        <div className="lg:col-span-5">
          <div className="rounded-3xl border border-[#E4E1D2] bg-white p-6">
            <h2 className="font-serif text-xl font-semibold text-[#1B2A20]">
              Items &amp; Receipt
            </h2>

            <div className="mt-4 divide-y divide-[#EFECE0]">
              {order.items.map((item) => (
                <div
                  key={`${item.productId}-${item.weightLabel}`}
                  className="flex items-center gap-3 py-3"
                >
                  <Link
                    href={`/product/${item.slug}`}
                    className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#F4F2E8]"
                  >
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/product/${item.slug}`}
                      className="truncate text-sm font-semibold text-[#1B2A20] hover:text-[#244D34]"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-[#5B6960]">
                      {item.weightLabel} × {item.quantity}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-[#1B2A20]">
                    {formatINR(item.unitPrice * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-2 border-t border-[#EFECE0] pt-4 text-sm">
              <div className="flex justify-between text-[#5B6960]">
                <span>Subtotal</span>
                <span>{formatINR(order.subtotal)}</span>
              </div>
              {order.itemSavings > 0 && (
                <div className="flex justify-between text-xs font-medium text-[#244D34]">
                  <span>Farm Savings</span>
                  <span>−{formatINR(order.itemSavings)}</span>
                </div>
              )}
              {order.promoDiscount > 0 && (
                <div className="flex justify-between text-xs font-medium text-[#244D34]">
                  <span>Promo ({order.promoCode})</span>
                  <span>−{formatINR(order.promoDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#5B6960]">
                <span>Delivery Fee</span>
                <span className="font-semibold text-[#244D34]">
                  {order.deliveryFee === 0 ? "FREE" : formatINR(order.deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#EFECE0] pt-3 text-base font-bold text-[#1B2A20]">
                <span>Total Paid ({order.paymentMethod.toUpperCase()})</span>
                <span>{formatINR(order.total)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OrderTrackingPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
          <Skeleton className="h-72 w-full rounded-3xl" />
        </div>
      }
    >
      <OrderDetailInner />
    </Suspense>
  );
}

