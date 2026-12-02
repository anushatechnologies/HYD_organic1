import { SEED_SUBSCRIPTIONS } from "@/data/seedOrders";
import { SUBSCRIPTION_PLANS } from "@/data/subscriptions";
import { supabase, resolveMediaUrl } from "@/lib/supabase";
import { readStorage, simulateRequest, writeStorage } from "./apiClient";

const SUBSCRIPTIONS_KEY = "hyd_organic_subscriptions_v1";

function loadLocalSubscriptions() {
  const stored = readStorage(SUBSCRIPTIONS_KEY, null);
  if (!stored) {
    writeStorage(SUBSCRIPTIONS_KEY, SEED_SUBSCRIPTIONS);
    return SEED_SUBSCRIPTIONS;
  }
  return stored;
}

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
  try {
    const { data } = await supabase.auth.getUser();
    return data?.user ?? null;
  } catch {
    return null;
  }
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
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from("subscription_plans")
          .select("*")
          .eq("is_active", true);
        if (!error && Array.isArray(data) && data.length > 0) {
          return data.map(mapPlanRow);
        }
      } catch {
        // Fallback to local plans
      }
    }
    return SUBSCRIPTION_PLANS;
  },

  async getActiveSubscriptions() {
    const user = await getAuthedUser();
    if (user && supabase) {
      const { data, error } = await supabase
        .from("user_subscriptions")
        .select("*")
        .eq("user_id", user.id)
        .neq("status", "cancelled")
        .order("created_at", { ascending: false });
      if (!error && Array.isArray(data)) {
        return data.map(mapUserSubscriptionRow);
      }
    }
    return simulateRequest(() => loadLocalSubscriptions(), { delayMs: 100 });
  },

  async createSubscription(input) {
    const price =
      input.frequency === "weekly" ? input.plan.weeklyPrice : input.plan.biweeklyPrice;

    const user = await getAuthedUser();
    if (user && supabase) {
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

      if (!error && data) {
        return mapUserSubscriptionRow(data);
      }
    }

    return simulateRequest(
      () => {
        const created = {
          id: `act-sub-${Date.now()}`,
          planId: input.plan.id,
          planName: input.plan.name,
          frequency: input.frequency,
          deliveryDay: input.deliveryDay,
          deliverySlotLabel: input.deliverySlotLabel,
          excludedItems: input.excludedItems,
          addressLabel: input.addressLabel,
          pincode: input.pincode,
          status: "active",
          nextDeliveryDate: `Upcoming ${input.deliveryDay}`,
          pricePerDelivery: price,
          createdAt: new Date().toISOString(),
        };
        const current = loadLocalSubscriptions();
        const updated = [created, ...current];
        writeStorage(SUBSCRIPTIONS_KEY, updated);
        return created;
      },
      { delayMs: 140 }
    );
  },

  async toggleSubscriptionStatus(id) {
    const user = await getAuthedUser();
    if (user && supabase && /^[0-9a-f-]{36}$/i.test(id)) {
      const { data: cur } = await supabase
        .from("user_subscriptions")
        .select("status")
        .eq("id", id)
        .eq("user_id", user.id)
        .single();
      if (cur) {
        await supabase
          .from("user_subscriptions")
          .update({ status: cur.status === "active" ? "paused" : "active" })
          .eq("id", id)
          .eq("user_id", user.id);
        return this.getActiveSubscriptions();
      }
    }

    return simulateRequest(
      () => {
        const current = loadLocalSubscriptions();
        const updated = current.map((sub) =>
          sub.id === id
            ? { ...sub, status: sub.status === "active" ? "paused" : "active" }
            : sub
        );
        writeStorage(SUBSCRIPTIONS_KEY, updated);
        return updated;
      },
      { delayMs: 120 }
    );
  },

  async cancelSubscription(id) {
    const user = await getAuthedUser();
    if (user && supabase && /^[0-9a-f-]{36}$/i.test(id)) {
      await supabase
        .from("user_subscriptions")
        .update({ status: "cancelled" })
        .eq("id", id)
        .eq("user_id", user.id);
      return this.getActiveSubscriptions();
    }

    return simulateRequest(
      () => {
        const current = loadLocalSubscriptions();
        const updated = current.filter((sub) => sub.id !== id);
        writeStorage(SUBSCRIPTIONS_KEY, updated);
        return updated;
      },
      { delayMs: 120 }
    );
  },
};
