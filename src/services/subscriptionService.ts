import { SEED_SUBSCRIPTIONS } from "@/data/seedOrders";
import { SUBSCRIPTION_PLANS } from "@/data/subscriptions";
import { ActiveSubscription, SubscriptionFrequency, SubscriptionPlan } from "@/types";
import { readStorage, simulateRequest, writeStorage } from "./apiClient";

const SUBSCRIPTIONS_KEY = "hyd_organic_subscriptions_v1";

function loadSubscriptions(): ActiveSubscription[] {
  const stored = readStorage<ActiveSubscription[] | null>(SUBSCRIPTIONS_KEY, null);
  if (!stored) {
    writeStorage(SUBSCRIPTIONS_KEY, SEED_SUBSCRIPTIONS);
    return SEED_SUBSCRIPTIONS;
  }
  return stored;
}

export interface CreateSubscriptionInput {
  plan: SubscriptionPlan;
  frequency: SubscriptionFrequency;
  deliveryDay: string;
  deliverySlotLabel: string;
  excludedItems: string[];
  addressLabel: string;
  pincode: string;
}

export const subscriptionService = {
  async getPlans(): Promise<SubscriptionPlan[]> {
    return simulateRequest(() => SUBSCRIPTION_PLANS, { delayMs: 140 });
  },

  async getActiveSubscriptions(): Promise<ActiveSubscription[]> {
    return simulateRequest(() => loadSubscriptions(), { delayMs: 150 });
  },

  async createSubscription(input: CreateSubscriptionInput): Promise<ActiveSubscription> {
    return simulateRequest(
      () => {
        const price =
          input.frequency === "weekly" ? input.plan.weeklyPrice : input.plan.biweeklyPrice;
        const created: ActiveSubscription = {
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
        const current = loadSubscriptions();
        const updated = [created, ...current];
        writeStorage(SUBSCRIPTIONS_KEY, updated);
        return created;
      },
      { delayMs: 220 }
    );
  },

  async toggleSubscriptionStatus(id: string): Promise<ActiveSubscription[]> {
    return simulateRequest(
      () => {
        const current = loadSubscriptions();
        const updated = current.map((sub) =>
          sub.id === id
            ? { ...sub, status: (sub.status === "active" ? "paused" : "active") as "active" | "paused" }
            : sub
        );
        writeStorage(SUBSCRIPTIONS_KEY, updated);
        return updated;
      },
      { delayMs: 160 }
    );
  },

  async cancelSubscription(id: string): Promise<ActiveSubscription[]> {
    return simulateRequest(
      () => {
        const current = loadSubscriptions();
        const updated = current.filter((sub) => sub.id !== id);
        writeStorage(SUBSCRIPTIONS_KEY, updated);
        return updated;
      },
      { delayMs: 160 }
    );
  },
};

