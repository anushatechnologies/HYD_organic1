import {
  DEMO_CATEGORIES,
  DEMO_LOCATIONS,
  DEMO_ORDERS,
  DEMO_PRODUCTS,
  DEMO_PROMOS,
  DEMO_SLOTS,
  DEMO_SUBSCRIPTION_PLANS,
  DEMO_USER_SUBSCRIPTIONS,
} from "@/data/demoData";
import { STORAGE_BUCKET, resolveMediaUrl, supabase } from "@/lib/supabase";

let demoState = {
  categories: structuredClone(DEMO_CATEGORIES),
  products: structuredClone(DEMO_PRODUCTS),
  orders: structuredClone(DEMO_ORDERS),
  locations: structuredClone(DEMO_LOCATIONS),
  slots: structuredClone(DEMO_SLOTS),
  promos: structuredClone(DEMO_PROMOS),
  plans: structuredClone(DEMO_SUBSCRIPTION_PLANS),
  userSubscriptions: structuredClone(DEMO_USER_SUBSCRIPTIONS),
  media: [
    { name: "categories/cat-vegetables.jpg", url: "/images/cat-vegetables.jpg", size: 142000 },
    { name: "categories/cat-greens.jpg", url: "/images/cat-greens.jpg", size: 128000 },
    { name: "categories/cat-dairy-oils.jpg", url: "/images/cat-dairy-oils.jpg", size: 156000 },
  ],
};

function requireClient(demoMode) {
  if (demoMode) return null;
  if (!supabase) {
    throw new Error("Supabase environment variables are not configured.");
  }
  return supabase;
}

function formatError(err, fallback) {
  if (!err) return fallback;
  const msg = err.message || fallback;
  if (msg.includes("permission denied") || msg.includes("42501")) {
    return "Permission denied by Supabase RLS/grants. Run supabase/06_admin.sql in Supabase SQL Editor and promote your user to admin.";
  }
  return msg;
}

// ---------------- OVERVIEW DASHBOARD ----------------
export async function fetchDashboardSnapshot(demoMode = false) {
  if (demoMode) {
    return {
      orders: demoState.orders,
      products: demoState.products,
      categories: demoState.categories,
      userSubscriptions: demoState.userSubscriptions,
      locations: demoState.locations,
    };
  }
  const client = requireClient(false);
  const [ordersRes, productsRes, catsRes, subsRes, locsRes] = await Promise.all([
    client
      .from("orders")
      .select("*, order_items(*), order_timeline_events(*)")
      .order("created_at", { ascending: false })
      .limit(200),
    client
      .from("products")
      .select("*, product_variants(*)")
      .order("created_at", { ascending: false }),
    client.from("categories").select("*").order("sort_order", { ascending: true }),
    client.from("user_subscriptions").select("*").order("created_at", { ascending: false }),
    client.from("serviceable_locations").select("*").order("pincode", { ascending: true }),
  ]);

  const firstErr =
    ordersRes.error || productsRes.error || catsRes.error || subsRes.error || locsRes.error;
  if (firstErr) {
    throw new Error(formatError(firstErr, "Failed to load dashboard data."));
  }

  return {
    orders: ordersRes.data ?? [],
    products: productsRes.data ?? [],
    categories: catsRes.data ?? [],
    userSubscriptions: subsRes.data ?? [],
    locations: locsRes.data ?? [],
  };
}

// ---------------- ORDERS ----------------
export async function listOrders(demoMode = false) {
  if (demoMode) return demoState.orders;
  const client = requireClient(false);
  const { data, error } = await client
    .from("orders")
    .select("*, order_items(*), order_timeline_events(*)")
    .order("created_at", { ascending: false });
  if (error) throw new Error(formatError(error, "Unable to load orders."));
  return (data ?? []).map((order) => ({
    ...order,
    order_timeline_events: [...(order.order_timeline_events ?? [])].sort(
      (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
    ),
  }));
}

export async function updateOrderFulfillment(
  { orderId, status, riderName, riderPhone, paymentStatus },
  demoMode = false
) {
  if (demoMode) {
    const rankMap = {
      confirmed: 1,
      harvesting: 2,
      packed: 3,
      out_for_delivery: 4,
      delivered: 5,
    };
    demoState.orders = demoState.orders.map((ord) => {
      if (ord.id !== orderId) return ord;
      const targetRank = rankMap[status] ?? 0;
      return {
        ...ord,
        status,
        rider_name: riderName?.trim() || ord.rider_name,
        rider_phone: riderPhone?.trim() || ord.rider_phone,
        payment_status: paymentStatus || ord.payment_status,
        order_timeline_events:
          status === "cancelled"
            ? ord.order_timeline_events
            : (ord.order_timeline_events ?? []).map((ev) => ({
                ...ev,
                completed: ev.sort_order <= targetRank,
                completed_at:
                  ev.sort_order <= targetRank ? ev.completed_at || new Date().toISOString() : null,
              })),
      };
    });
    return;
  }

  const client = requireClient(false);
  const { error } = await client.rpc("admin_advance_order_status", {
    p_order_id: orderId,
    p_status: status,
    p_rider_name: riderName?.trim() || null,
    p_rider_phone: riderPhone?.trim() || null,
    p_payment_status: paymentStatus || null,
  });
  if (error) throw new Error(formatError(error, "Failed to update order status."));
}

// ---------------- PRODUCTS & VARIANTS ----------------
export async function listProducts(demoMode = false) {
  if (demoMode) return demoState.products;
  const client = requireClient(false);
  const { data, error } = await client
    .from("products")
    .select("*, product_variants(*)")
    .order("created_at", { ascending: false });
  if (error) throw new Error(formatError(error, "Unable to load products."));
  return (data ?? []).map((p) => ({
    ...p,
    product_variants: [...(p.product_variants ?? [])].sort(
      (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
    ),
  }));
}

export async function saveProductWithVariants(payload, variants, demoMode = false) {
  if (!variants || variants.length === 0) {
    throw new Error("Add at least one variant (pack size, price, MRP, SKU).");
  }

  const normalizedVariants = variants.map((v, idx) => ({
    id: v.id,
    product_id: payload.id,
    weight_label: v.weight_label.trim(),
    price: Number(v.price),
    mrp: Math.max(Number(v.mrp), Number(v.price)),
    in_stock: Boolean(v.in_stock),
    stock_qty: Math.max(0, Number(v.stock_qty ?? 0)),
    sku: v.sku.trim(),
    sort_order: idx + 1,
  }));

  const chosenDefaultId = normalizedVariants.some((v) => v.id === payload.default_variant_id)
    ? payload.default_variant_id
    : normalizedVariants[0].id;

  if (demoMode) {
    const nextProduct = {
      ...payload,
      default_variant_id: chosenDefaultId,
      product_variants: normalizedVariants,
    };
    const exists = demoState.products.some((p) => p.id === payload.id);
    demoState.products = exists
      ? demoState.products.map((p) => (p.id === payload.id ? nextProduct : p))
      : [nextProduct, ...demoState.products];
    return nextProduct;
  }

  const client = requireClient(false);
  const { product_variants: _ignored, ...productRow } = payload;

  const { error: prodErr } = await client
    .from("products")
    .upsert({ ...productRow, default_variant_id: null }, { onConflict: "id" });
  if (prodErr) throw new Error(formatError(prodErr, "Failed to save product."));

  const { error: varErr } = await client
    .from("product_variants")
    .upsert(normalizedVariants, { onConflict: "id" });
  if (varErr) throw new Error(formatError(varErr, "Failed to save product variants."));

  const { error: defErr } = await client
    .from("products")
    .update({ default_variant_id: chosenDefaultId })
    .eq("id", payload.id);
  if (defErr) throw new Error(formatError(defErr, "Failed to assign default variant."));
}

export async function toggleProductFlag(productId, field, value, demoMode = false) {
  if (demoMode) {
    demoState.products = demoState.products.map((p) =>
      p.id === productId ? { ...p, [field]: value } : p
    );
    return;
  }
  const client = requireClient(false);
  const { error } = await client.from("products").update({ [field]: value }).eq("id", productId);
  if (error) throw new Error(formatError(error, "Failed to update product flag."));
}

export async function deleteProduct(productId, demoMode = false) {
  if (demoMode) {
    demoState.products = demoState.products.filter((p) => p.id !== productId);
    return;
  }
  const client = requireClient(false);
  const { error } = await client.from("products").delete().eq("id", productId);
  if (error) {
    throw new Error(
      formatError(
        error,
        "Cannot delete product (it may be referenced by existing orders — mark Active = false instead)."
      )
    );
  }
}

// ---------------- CATEGORIES ----------------
export async function listCategories(demoMode = false) {
  if (demoMode) return demoState.categories;
  const client = requireClient(false);
  const { data, error } = await client
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) throw new Error(formatError(error, "Unable to load categories."));
  return data ?? [];
}

export async function saveCategory(cat, demoMode = false) {
  if (demoMode) {
    const exists = demoState.categories.some((c) => c.id === cat.id);
    demoState.categories = exists
      ? demoState.categories.map((c) => (c.id === cat.id ? cat : c))
      : [...demoState.categories, cat];
    return;
  }
  const client = requireClient(false);
  const { error } = await client.from("categories").upsert(cat, { onConflict: "id" });
  if (error) throw new Error(formatError(error, "Failed to save category."));
}

export async function deleteCategory(categoryId, demoMode = false) {
  if (demoMode) {
    demoState.categories = demoState.categories.filter((c) => c.id !== categoryId);
    return;
  }
  const client = requireClient(false);
  const { error } = await client.from("categories").delete().eq("id", categoryId);
  if (error) throw new Error(formatError(error, "Cannot delete category in use by products."));
}

// ---------------- SUBSCRIPTIONS & PROMOS ----------------
export async function listSubscriptionsAndPromos(demoMode = false) {
  if (demoMode) {
    return {
      userSubscriptions: demoState.userSubscriptions,
      plans: demoState.plans,
      promos: demoState.promos,
    };
  }
  const client = requireClient(false);
  const [userSubsRes, plansRes, promosRes] = await Promise.all([
    client.from("user_subscriptions").select("*").order("created_at", { ascending: false }),
    client.from("subscription_plans").select("*").order("weekly_price", { ascending: true }),
    client.from("promo_codes").select("*").order("code", { ascending: true }),
  ]);
  const err = userSubsRes.error || plansRes.error || promosRes.error;
  if (err) throw new Error(formatError(err, "Unable to load subscriptions & promo codes."));
  return {
    userSubscriptions: userSubsRes.data ?? [],
    plans: plansRes.data ?? [],
    promos: promosRes.data ?? [],
  };
}

export async function updateUserSubscriptionStatus(subId, status, demoMode = false) {
  if (demoMode) {
    demoState.userSubscriptions = demoState.userSubscriptions.map((s) =>
      s.id === subId ? { ...s, status } : s
    );
    return;
  }
  const client = requireClient(false);
  const { error } = await client.from("user_subscriptions").update({ status }).eq("id", subId);
  if (error) throw new Error(formatError(error, "Failed to update subscription status."));
}

export async function saveSubscriptionPlan(plan, demoMode = false) {
  if (demoMode) {
    const exists = demoState.plans.some((p) => p.id === plan.id);
    demoState.plans = exists
      ? demoState.plans.map((p) => (p.id === plan.id ? plan : p))
      : [...demoState.plans, plan];
    return;
  }
  const client = requireClient(false);
  const { error } = await client.from("subscription_plans").upsert(plan, { onConflict: "id" });
  if (error) throw new Error(formatError(error, "Failed to save subscription plan."));
}

export async function savePromoCode(promo, demoMode = false) {
  const payload = { ...promo, code: promo.code.trim().toUpperCase() };
  if (demoMode) {
    const exists = demoState.promos.some((p) => p.code === payload.code);
    demoState.promos = exists
      ? demoState.promos.map((p) => (p.code === payload.code ? payload : p))
      : [...demoState.promos, payload];
    return;
  }
  const client = requireClient(false);
  const { error } = await client.from("promo_codes").upsert(payload, { onConflict: "code" });
  if (error) throw new Error(formatError(error, "Failed to save promo code."));
}

export async function deletePromoCode(code, demoMode = false) {
  if (demoMode) {
    demoState.promos = demoState.promos.filter((p) => p.code !== code);
    return;
  }
  const client = requireClient(false);
  const { error } = await client.from("promo_codes").delete().eq("code", code);
  if (error) throw new Error(formatError(error, "Cannot delete promo code (may be referenced on orders)."));
}

// ---------------- HYDERABAD ZONES & SLOTS ----------------
export async function listZonesAndSlots(demoMode = false) {
  if (demoMode) {
    return { locations: demoState.locations, slots: demoState.slots };
  }
  const client = requireClient(false);
  const [locsRes, slotsRes] = await Promise.all([
    client.from("serviceable_locations").select("*").order("pincode", { ascending: true }),
    client.from("delivery_slots").select("*").order("sort_order", { ascending: true }),
  ]);
  const err = locsRes.error || slotsRes.error;
  if (err) throw new Error(formatError(err, "Unable to load serviceable areas & slots."));
  return {
    locations: locsRes.data ?? [],
    slots: slotsRes.data ?? [],
  };
}

export async function saveLocation(loc, demoMode = false) {
  if (demoMode) {
    const exists = demoState.locations.some((l) => l.pincode === loc.pincode);
    demoState.locations = exists
      ? demoState.locations.map((l) => (l.pincode === loc.pincode ? loc : l))
      : [...demoState.locations, loc];
    return;
  }
  const client = requireClient(false);
  const { error } = await client
    .from("serviceable_locations")
    .upsert(loc, { onConflict: "pincode" });
  if (error) throw new Error(formatError(error, "Failed to save serviceable pincode."));
}

export async function deleteLocation(pincode, demoMode = false) {
  if (demoMode) {
    demoState.locations = demoState.locations.filter((l) => l.pincode !== pincode);
    return;
  }
  const client = requireClient(false);
  const { error } = await client.from("serviceable_locations").delete().eq("pincode", pincode);
  if (error) throw new Error(formatError(error, "Cannot delete pincode in use."));
}

export async function saveDeliverySlot(slot, demoMode = false) {
  if (demoMode) {
    const exists = demoState.slots.some((s) => s.id === slot.id);
    demoState.slots = exists
      ? demoState.slots.map((s) => (s.id === slot.id ? slot : s))
      : [...demoState.slots, slot];
    return;
  }
  const client = requireClient(false);
  const { error } = await client.from("delivery_slots").upsert(slot, { onConflict: "id" });
  if (error) throw new Error(formatError(error, "Failed to save delivery slot."));
}

export async function deleteDeliverySlot(slotId, demoMode = false) {
  if (demoMode) {
    demoState.slots = demoState.slots.filter((s) => s.id !== slotId);
    return;
  }
  const client = requireClient(false);
  const { error } = await client.from("delivery_slots").delete().eq("id", slotId);
  if (error) throw new Error(formatError(error, "Failed to delete delivery slot."));
}

// ---------------- STORAGE MEDIA ----------------
export async function listStorageMedia(folder = "", demoMode = false) {
  if (demoMode) {
    return demoState.media.filter((m) => !folder || m.name.startsWith(`${folder}/`));
  }
  const client = requireClient(false);
  const prefix = folder.replace(/^\/+|\/+$/g, "");
  const { data, error } = await client.storage.from(STORAGE_BUCKET).list(prefix, {
    limit: 100,
    sortBy: { column: "created_at", order: "desc" },
  });
  if (error) throw new Error(formatError(error, "Failed to list Storage bucket objects."));

  return (data ?? [])
    .filter((item) => item.id && item.name !== ".emptyFolderPlaceholder")
    .map((item) => {
      const fullPath = prefix ? `${prefix}/${item.name}` : item.name;
      return {
        name: fullPath,
        url: resolveMediaUrl(fullPath),
        size: item.metadata?.size ?? 0,
        updatedAt: item.updated_at || item.created_at,
      };
    });
}

export async function uploadStorageMedia(file, folder = "products", demoMode = false) {
  const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]+/g, "-").toLowerCase()}`;
  const cleanFolder = folder.replace(/^\/+|\/+$/g, "");
  const objectPath = cleanFolder ? `${cleanFolder}/${safeName}` : safeName;

  if (demoMode) {
    const objectUrl = URL.createObjectURL(file);
    const created = { name: objectPath, url: objectUrl, size: file.size };
    demoState.media = [created, ...demoState.media];
    return created;
  }

  const client = requireClient(false);
  const { error } = await client.storage.from(STORAGE_BUCKET).upload(objectPath, file, {
    cacheControl: "3600",
    upsert: true,
  });
  if (error) throw new Error(formatError(error, "Storage upload failed."));
  return {
    name: objectPath,
    url: resolveMediaUrl(objectPath),
    size: file.size,
  };
}

export async function deleteStorageMedia(objectPath, demoMode = false) {
  if (demoMode) {
    demoState.media = demoState.media.filter((m) => m.name !== objectPath);
    return;
  }
  const client = requireClient(false);
  const { error } = await client.storage.from(STORAGE_BUCKET).remove([objectPath]);
  if (error) throw new Error(formatError(error, "Failed to delete storage object."));
}

