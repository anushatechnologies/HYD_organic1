import { STORAGE_BUCKET, resolveMediaUrl, supabase } from "@/lib/supabase";

function requireClient() {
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

export async function fetchDashboardSnapshot() {
  const client = requireClient();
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

export async function listOrders() {
  const client = requireClient();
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

export async function updateOrderFulfillment({
  orderId,
  status,
  riderName,
  riderPhone,
  paymentStatus,
}) {
  const client = requireClient();
  const { error } = await client.rpc("admin_advance_order_status", {
    p_order_id: orderId,
    p_status: status,
    p_rider_name: riderName?.trim() || null,
    p_rider_phone: riderPhone?.trim() || null,
    p_payment_status: paymentStatus || null,
  });
  if (error) throw new Error(formatError(error, "Failed to update order status."));
}

export async function listProducts() {
  const client = requireClient();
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

export async function saveProductWithVariants(payload, variants) {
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

  const client = requireClient();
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

export async function toggleProductFlag(productId, field, value) {
  const client = requireClient();
  const { error } = await client.from("products").update({ [field]: value }).eq("id", productId);
  if (error) throw new Error(formatError(error, "Failed to update product flag."));
}

export async function deleteProduct(productId) {
  const client = requireClient();
  const { error } = await client.from("products").delete().eq("id", productId);
  if (error) {
    throw new Error(
      formatError(
        error,
        "Cannot delete product (it may be referenced by existing orders — mark Visible = false instead)."
      )
    );
  }
}

export async function listCategories() {
  const client = requireClient();
  const { data, error } = await client
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) throw new Error(formatError(error, "Unable to load categories."));
  return data ?? [];
}

export async function saveCategory(cat) {
  const client = requireClient();
  const { error } = await client.from("categories").upsert(cat, { onConflict: "id" });
  if (error) throw new Error(formatError(error, "Failed to save category."));
}

export async function deleteCategory(categoryId) {
  const client = requireClient();
  const { error } = await client.from("categories").delete().eq("id", categoryId);
  if (error) throw new Error(formatError(error, "Cannot delete category in use by products."));
}

export async function listSubscriptionsAndPromos() {
  const client = requireClient();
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

export async function updateUserSubscriptionStatus(subId, status) {
  const client = requireClient();
  const { error } = await client.from("user_subscriptions").update({ status }).eq("id", subId);
  if (error) throw new Error(formatError(error, "Failed to update subscription status."));
}

export async function saveSubscriptionPlan(plan) {
  const client = requireClient();
  const { error } = await client.from("subscription_plans").upsert(plan, { onConflict: "id" });
  if (error) throw new Error(formatError(error, "Failed to save subscription plan."));
}

export async function savePromoCode(promo) {
  const payload = { ...promo, code: promo.code.trim().toUpperCase() };
  const client = requireClient();
  const { error } = await client.from("promo_codes").upsert(payload, { onConflict: "code" });
  if (error) throw new Error(formatError(error, "Failed to save promo code."));
}

export async function deletePromoCode(code) {
  const client = requireClient();
  const { error } = await client.from("promo_codes").delete().eq("code", code);
  if (error) throw new Error(formatError(error, "Cannot delete promo code (may be referenced on orders)."));
}

export async function listZonesAndSlots() {
  const client = requireClient();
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

export async function saveLocation(loc) {
  const client = requireClient();
  const { error } = await client
    .from("serviceable_locations")
    .upsert(loc, { onConflict: "pincode" });
  if (error) throw new Error(formatError(error, "Failed to save serviceable pincode."));
}

export async function deleteLocation(pincode) {
  const client = requireClient();
  const { error } = await client.from("serviceable_locations").delete().eq("pincode", pincode);
  if (error) throw new Error(formatError(error, "Cannot delete pincode in use."));
}

export async function saveDeliverySlot(slot) {
  const client = requireClient();
  const { error } = await client.from("delivery_slots").upsert(slot, { onConflict: "id" });
  if (error) throw new Error(formatError(error, "Failed to save delivery slot."));
}

export async function deleteDeliverySlot(slotId) {
  const client = requireClient();
  const { error } = await client.from("delivery_slots").delete().eq("id", slotId);
  if (error) throw new Error(formatError(error, "Failed to delete delivery slot."));
}

export async function listStorageMedia(folder = "") {
  const client = requireClient();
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

export async function uploadStorageMedia(file, folder = "products") {
  const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]+/g, "-").toLowerCase()}`;
  const cleanFolder = folder.replace(/^\/+|\/+$/g, "");
  const objectPath = cleanFolder ? `${cleanFolder}/${safeName}` : safeName;

  const client = requireClient();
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

export async function deleteStorageMedia(objectPath) {
  const client = requireClient();
  const { error } = await client.storage.from(STORAGE_BUCKET).remove([objectPath]);
  if (error) throw new Error(formatError(error, "Failed to delete storage object."));
}
