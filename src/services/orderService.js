import { PROMO_CODES } from "@/data/locations";
import { PRODUCTS } from "@/data/products";
import { SEED_ORDERS } from "@/data/seedOrders";
import { supabase } from "@/lib/supabase";
import { readStorage, ServiceError, simulateRequest, writeStorage } from "./apiClient";

const ORDERS_KEY = "hyd_organic_orders_v1";

function loadLocalOrders() {
  const stored = readStorage(ORDERS_KEY, null);
  if (!stored || stored.length === 0) {
    writeStorage(ORDERS_KEY, SEED_ORDERS);
    return SEED_ORDERS;
  }
  return stored;
}

const STATUS_SEQUENCE = [
  "confirmed",
  "harvesting",
  "packed",
  "out_for_delivery",
  "delivered",
];

async function getAuthedUser() {
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getUser();
    return data?.user ?? null;
  } catch {
    return null;
  }
}

function mapOrderRow(row) {
  const addr = row.address_snapshot ?? {};
  const slot = row.delivery_slot_snapshot ?? {};

  return {
    id: row.id,
    orderNumber: row.order_number,
    createdAt: row.created_at,
    status: row.status,
    items: (row.order_items ?? []).map((item) => ({
      productId: item.product_id,
      variantId: item.variant_id,
      slug: item.slug,
      name: item.name,
      image: item.image,
      weightLabel: item.weight_label,
      quantity: item.quantity,
      unitPrice: item.unit_price,
      mrp: item.mrp,
    })),
    subtotal: row.subtotal,
    itemSavings: row.item_savings,
    promoDiscount: row.promo_discount,
    promoCode: row.promo_code ?? undefined,
    deliveryFee: row.delivery_fee,
    total: row.total,
    address: {
      id: addr.id,
      label: addr.label ?? "Home",
      recipientName: addr.recipient_name ?? addr.recipientName ?? "",
      phone: addr.phone ?? "",
      flatDoor: addr.flat_door ?? addr.flatDoor ?? "",
      streetColony: addr.street_colony ?? addr.streetColony ?? "",
      landmark: addr.landmark,
      area: addr.area ?? "",
      city: addr.city ?? "Hyderabad",
      pincode: addr.pincode ?? "",
    },
    deliverySlot: {
      id: slot.id,
      dayLabel: slot.day_label ?? slot.dayLabel ?? "Tomorrow",
      dateLabel: slot.date_label ?? slot.dateLabel ?? "",
      timeRange: slot.time_range ?? slot.timeRange ?? "",
      tag: slot.tag ?? "Early Morning",
    },
    paymentMethod: row.payment_method,
    riderName: row.rider_name ?? undefined,
    riderPhone: row.rider_phone ?? undefined,
    timeline: [...(row.order_timeline_events ?? [])]
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      .map((step) => ({
        status: step.status,
        title: step.title,
        description: step.description,
        completed: Boolean(step.completed),
        timestamp: step.completed_at
          ? new Date(step.completed_at).toLocaleTimeString("en-IN", {
              hour: "2-digit",
              minute: "2-digit",
            })
          : undefined,
      })),
  };
}

export const orderService = {
  async getOrders() {
    const user = await getAuthedUser();
    if (user && supabase) {
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(*), order_timeline_events(*)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (!error && Array.isArray(data)) {
        return data.map(mapOrderRow);
      }
    }
    return simulateRequest(() => loadLocalOrders(), { delayMs: 120 });
  },

  async getOrderById(id) {
    const user = await getAuthedUser();
    if (user && supabase && /^[0-9a-f-]{36}$/i.test(id)) {
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(*), order_timeline_events(*)")
        .eq("id", id)
        .eq("user_id", user.id)
        .maybeSingle();
      if (!error && data) {
        return mapOrderRow(data);
      }
    }
    return simulateRequest(
      () => loadLocalOrders().find((o) => o.id === id || o.orderNumber === id),
      { delayMs: 100 }
    );
  },

  async validatePromoCode(code, subtotal) {
    const normalized = code.trim().toUpperCase();
    let found = null;

    if (supabase) {
      try {
        const { data, error } = await supabase
          .from("promo_codes")
          .select("*")
          .eq("code", normalized)
          .eq("is_active", true)
          .maybeSingle();
        if (!error && data) {
          found = {
            code: data.code,
            description: data.description,
            discountType: data.discount_type,
            value: data.value,
            minOrder: data.min_order,
            maxDiscount: data.max_discount ?? undefined,
          };
        }
      } catch {
        // Fallback below
      }
    }

    if (!found) {
      found = PROMO_CODES.find((p) => p.code === normalized) ?? null;
    }

    if (!found) {
      throw new ServiceError(`Promo code "${normalized}" is invalid or expired.`, 404, false);
    }
    if (subtotal < found.minOrder) {
      throw new ServiceError(
        `Add ₹${found.minOrder - subtotal} more to unlock ${found.code}.`,
        400,
        false
      );
    }
    return found;
  },

  async createOrder(input) {
    if (input.items.length === 0) {
      throw new ServiceError("Your basket is empty.", 400, false);
    }

    const user = await getAuthedUser();
    const isUuidAddr =
      typeof input.address?.id === "string" &&
      /^[0-9a-f-]{36}$/i.test(input.address.id);

    if (user && supabase && isUuidAddr) {
      const rpcItems = input.items.map((item) => {
        const product = PRODUCTS.find((p) => p.id === item.productId);
        const variant = product?.variants.find((v) => v.weightLabel === item.weightLabel);
        return {
          product_id: item.productId,
          variant_id: item.variantId ?? variant?.id,
          quantity: item.quantity,
        };
      });

      const { data: orderId, error } = await supabase.rpc("place_order", {
        p_address_id: input.address.id,
        p_slot_id: input.deliverySlot.id,
        p_payment_method: input.paymentMethod,
        p_promo_code: input.promoCode ?? null,
        p_items: rpcItems,
      });

      if (!error && orderId) {
        const created = await this.getOrderById(orderId);
        if (created) return created;
      }
    }

    return simulateRequest(
      () => {
        const now = new Date();
        const orderNum = `HYD-2612-${Math.floor(1000 + Math.random() * 9000)}`;
        const timeStr = now.toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
        });

        const newOrder = {
          id: `ord-${Date.now()}`,
          orderNumber: orderNum,
          createdAt: now.toISOString(),
          status: "confirmed",
          items: input.items,
          subtotal: input.subtotal,
          itemSavings: input.itemSavings,
          promoDiscount: input.promoDiscount,
          promoCode: input.promoCode,
          deliveryFee: input.deliveryFee,
          total: input.total,
          address: input.address,
          deliverySlot: input.deliverySlot,
          paymentMethod: input.paymentMethod,
          riderName: "Assigned before dispatch",
          timeline: [
            {
              status: "confirmed",
              title: "Order Confirmed",
              description: `Scheduled for ${input.deliverySlot.dayLabel} (${input.deliverySlot.timeRange}) in ${input.address.area}.`,
              timestamp: timeStr,
              completed: true,
            },
            {
              status: "harvesting",
              title: "Farm Harvest Allocation",
              description: "Partner farms notified for fresh batch picking.",
              completed: false,
            },
            {
              status: "packed",
              title: "Quality Checked & Kraft Packed",
              description: "Hand-sorted at our Shamshabad packhouse.",
              completed: false,
            },
            {
              status: "out_for_delivery",
              title: "Out for Delivery",
              description: `Chilled van dispatch to ${input.address.pincode}.`,
              completed: false,
            },
            {
              status: "delivered",
              title: "Delivered to Doorstep",
              description: `Handover at ${input.address.flatDoor}.`,
              completed: false,
            },
          ],
        };

        const current = loadLocalOrders();
        const updated = [newOrder, ...current];
        writeStorage(ORDERS_KEY, updated);
        return newOrder;
      },
      { delayMs: 220 }
    );
  },

  async advanceOrderStatus(orderId) {
    return simulateRequest(
      () => {
        const orders = loadLocalOrders();
        const idx = orders.findIndex((o) => o.id === orderId);
        if (idx === -1) throw new ServiceError("Status simulation is only enabled for local demo orders.", 404, false);
        const order = orders[idx];
        if (order.status === "cancelled" || order.status === "delivered") {
          return order;
        }
        const curStepIdx = STATUS_SEQUENCE.indexOf(order.status);
        const nextStatus = STATUS_SEQUENCE[Math.min(curStepIdx + 1, STATUS_SEQUENCE.length - 1)];
        const nowStr = new Date().toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
        });

        const updatedTimeline = order.timeline.map((step) => {
          const stepPos = STATUS_SEQUENCE.indexOf(step.status);
          const nextPos = STATUS_SEQUENCE.indexOf(nextStatus);
          if (stepPos <= nextPos) {
            return {
              ...step,
              completed: true,
              timestamp: step.timestamp ?? nowStr,
            };
          }
          return step;
        });

        const updatedOrder = {
          ...order,
          status: nextStatus,
          riderName: nextStatus === "out_for_delivery" ? "Karthik Reddy" : order.riderName,
          riderPhone: nextStatus === "out_for_delivery" ? "+91 98495 66210" : order.riderPhone,
          timeline: updatedTimeline,
        };

        const nextOrders = [...orders];
        nextOrders[idx] = updatedOrder;
        writeStorage(ORDERS_KEY, nextOrders);
        return updatedOrder;
      },
      { delayMs: 140 }
    );
  },

  async cancelOrder(orderId) {
    const user = await getAuthedUser();
    if (user && supabase && /^[0-9a-f-]{36}$/i.test(orderId)) {
      const { error } = await supabase.rpc("cancel_my_order", { p_order_id: orderId });
      if (error) throw new ServiceError(error.message, 400, false);
      const updated = await this.getOrderById(orderId);
      if (updated) return updated;
    }

    return simulateRequest(
      () => {
        const orders = loadLocalOrders();
        const idx = orders.findIndex((o) => o.id === orderId);
        if (idx === -1) throw new ServiceError("Order not found.", 404, false);
        const order = orders[idx];
        if (order.status === "delivered") {
          throw new ServiceError("Delivered orders cannot be cancelled.", 400, false);
        }
        const updatedOrder = { ...order, status: "cancelled" };
        const nextOrders = [...orders];
        nextOrders[idx] = updatedOrder;
        writeStorage(ORDERS_KEY, nextOrders);
        return updatedOrder;
      },
      { delayMs: 140 }
    );
  },
};
