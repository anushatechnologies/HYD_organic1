import { supabase, resolveMediaUrl } from "@/lib/supabase";
import { ServiceError } from "./apiClient";

function mapPlanRow(row) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    subtitle: row.subtitle,
    weightEstimate: row.weight_estimate,
    serves: row.serves,
    weeklyPrice: row.weekly_price,
    biweeklyPrice: row.biweekly_price,
    mrp: row.mrp,
    image: resolveMediaUrl(row.image),
    badge: row.badge ?? undefined,
    includedHighlights: row.included_highlights ?? [],
    sampleBasket: row.sample_basket ?? [],
    exclusionOptions: row.exclusion_options ?? [],
  };
}

function mapUserSubscriptionRow(row) {
  return {
    id: row.id,
    planId: row.plan_id,
    planName: row.plan_name,
    frequency: row.frequency,
    deliveryDay: row.delivery_day,
    deliverySlotLabel: row.delivery_slot_label,
    excludedItems: row.excluded_items ?? [],
    addressLabel: row.address_label,
    pincode: row.pincode,
    status: row.status,
    nextDeliveryDate: row.next_delivery_date,
    pricePerDelivery: row.price_per_delivery,
    createdAt: row.created_at,
  };
}

async function getAuthedUser() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  return data?.user ?? null;
}

function computeNextDeliveryIsoDate(dayName) {
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const targetIdx = days.indexOf(dayName);
  const now = new Date();
  const diff = (targetIdx - now.getDay() + 7) % 7 || 7;
  const next = new Date(now);
  next.setDate(now.getDate() + diff);
  return next.toISOString().slice(0, 10);
}

export const subscriptionService = {
  async getPlans() {
    if (!supabase) {
      throw new ServiceError("Supabase database is not configured.", 503, true);
    }
    const { data, error } = await supabase
      .from("subscription_plans")
      .select("*")
      .eq("is_active", true);
    if (error) {
      throw new ServiceError(error.message || "Unable to load subscription plans.", 500, true);
    }
    return (data ?? []).map(mapPlanRow);
  },

  async getActiveSubscriptions() {
    if (!supabase) {
      throw new ServiceError("Supabase database is not configured.", 503, true);
    }
    const user = await getAuthedUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from("user_subscriptions")
      .select("*")
      .eq("user_id", user.id)
      .neq("status", "cancelled")
      .order("created_at", { ascending: false });

    if (error) {
      throw new ServiceError(error.message || "Unable to load subscriptions.", 500, true);
    }
    return (data ?? []).map(mapUserSubscriptionRow);
  },

  async createSubscription(input) {
    if (!supabase) {
      throw new ServiceError("Supabase database is not configured.", 503, true);
    }
    const user = await getAuthedUser();
    if (!user) {
      throw new ServiceError("Please sign in to start a weekly subscription crate.", 401, false);
    }

    const price =
      input.frequency === "weekly" ? input.plan.weeklyPrice : input.plan.biweeklyPrice;

    const { data, error } = await supabase
      .from("user_subscriptions")
      .insert({
        user_id: user.id,
        plan_id: input.plan.id,
        plan_name: input.plan.name,
        frequency: input.frequency,
        delivery_day: input.deliveryDay,
        delivery_slot_label: input.deliverySlotLabel,
        excluded_items: input.excludedItems,
        address_label: input.addressLabel,
        pincode: input.pincode,
        status: "active",
        next_delivery_date: computeNextDeliveryIsoDate(input.deliveryDay),
        price_per_delivery: price,
      })
      .select("*")
      .single();

    if (error || !data) {
      throw new ServiceError(error?.message || "Could not create subscription.", 400, false);
    }
    return mapUserSubscriptionRow(data);
  },

  async toggleSubscriptionStatus(id) {
    if (!supabase) {
      throw new ServiceError("Supabase database is not configured.", 503, true);
    }
    const user = await getAuthedUser();
    if (!user) {
      throw new ServiceError("Please sign in to manage your subscription.", 401, false);
    }

    const { data: cur, error: readErr } = await supabase
      .from("user_subscriptions")
      .select("status")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();
    if (readErr || !cur) {
      throw new ServiceError("Subscription not found.", 404, false);
    }

    const { error: updErr } = await supabase
      .from("user_subscriptions")
      .update({ status: cur.status === "active" ? "paused" : "active" })
      .eq("id", id)
      .eq("user_id", user.id);
    if (updErr) throw new ServiceError(updErr.message, 400, false);

    return this.getActiveSubscriptions();
  },

  async cancelSubscription(id) {
    if (!supabase) {
      throw new ServiceError("Supabase database is not configured.", 503, true);
    }
    const user = await getAuthedUser();
    if (!user) {
      throw new ServiceError("Please sign in to cancel your subscription.", 401, false);
    }

    const { error } = await supabase
      .from("user_subscriptions")
      .update({ status: "cancelled" })
      .eq("id", id)
      .eq("user_id", user.id);
    if (error) throw new ServiceError(error.message, 400, false);

    return this.getActiveSubscriptions();
  },
};
