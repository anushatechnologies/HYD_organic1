import { resolveMediaUrl, supabase } from "@/lib/supabase";
import { ServiceError } from "./apiClient";

async function getAuthedUser() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  return data?.user ?? null;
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
      image: resolveMediaUrl(item.image),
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
      dayLabel: slot.day_label ?? slot.dayLabel ?? "",
      dateLabel: slot.date_label ?? slot.dateLabel ?? "",
      timeRange: slot.time_range ?? slot.timeRange ?? "",
      tag: slot.tag ?? "",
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
    if (!supabase) {
      throw new ServiceError("Supabase database is not configured.", 503, true);
    }
    const user = await getAuthedUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from("orders")
      .select("*, order_items(*), order_timeline_events(*)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      throw new ServiceError(error.message || "Could not load orders.", 500, true);
    }
    return (data ?? []).map(mapOrderRow);
  },

  async getOrderById(id) {
    if (!supabase) {
      throw new ServiceError("Supabase database is not configured.", 503, true);
    }
    const user = await getAuthedUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from("orders")
      .select("*, order_items(*), order_timeline_events(*)")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      throw new ServiceError(error.message || "Could not load order tracking.", 500, true);
    }
    return data ? mapOrderRow(data) : null;
  },

  async validatePromoCode(code, subtotal) {
    if (!supabase) {
      throw new ServiceError("Supabase database is not configured.", 503, true);
    }
    const normalized = code.trim().toUpperCase();

    const { data, error } = await supabase
      .from("promo_codes")
      .select("*")
      .eq("code", normalized)
      .eq("is_active", true)
      .maybeSingle();

    if (error) {
      throw new ServiceError(error.message || "Could not validate promo code.", 500, true);
    }

    if (!data || (data.expires_at && new Date(data.expires_at) <= new Date())) {
      throw new ServiceError(`Promo code "${normalized}" is invalid or expired.`, 404, false);
    }

    const found = {
      code: data.code,
      description: data.description,
      discountType: data.discount_type,
      value: data.value,
      minOrder: data.min_order,
      maxDiscount: data.max_discount ?? undefined,
    };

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
    if (!supabase) {
      throw new ServiceError("Supabase database is not configured.", 503, true);
    }

    const user = await getAuthedUser();
    if (!user) {
      throw new ServiceError("Please sign in to place your order.", 401, false);
    }

    const rpcItems = input.items.map((item) => ({
      product_id: item.productId,
      variant_id: item.variantId,
      quantity: item.quantity,
    }));

    const { data: orderId, error } = await supabase.rpc("place_order", {
      p_address_id: input.address.id,
      p_slot_id: input.deliverySlot.id,
      p_payment_method: input.paymentMethod,
      p_promo_code: input.promoCode ?? null,
      p_items: rpcItems,
    });

    if (error || !orderId) {
      throw new ServiceError(error?.message || "Could not place order.", 400, false);
    }

    const created = await this.getOrderById(orderId);
    if (!created) {
      throw new ServiceError("Order created, but tracking details could not be loaded.", 500, true);
    }
    return created;
  },

  async cancelOrder(orderId) {
    if (!supabase) {
      throw new ServiceError("Supabase database is not configured.", 503, true);
    }
    const user = await getAuthedUser();
    if (!user) {
      throw new ServiceError("Please sign in to cancel an order.", 401, false);
    }

    const { error } = await supabase.rpc("cancel_my_order", { p_order_id: orderId });
    if (error) throw new ServiceError(error.message, 400, false);

    const updated = await this.getOrderById(orderId);
    if (!updated) throw new ServiceError("Order not found.", 404, false);
    return updated;
  },
};
