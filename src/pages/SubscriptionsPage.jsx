import { useEffect, useState } from "react";
import {
  CalendarSync,
  Check,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  Sprout,
  Trash2,
} from "lucide-react";
import { subscriptionService } from "@/services";
import { useLocationStore } from "@/store/useLocationStore";
import { useAuthStore } from "@/store/useAuthStore";
import { formatINR } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ErrorState } from "@/components/common/StateFeedback";
import { Skeleton } from "@/components/ui/skeleton";

const DELIVERY_DAYS = ["Wednesday", "Saturday", "Sunday"];
const DELIVERY_WINDOWS = ["6:00 AM – 9:00 AM", "5:00 PM – 8:00 PM"];

export default function SubscriptionsPage() {
  const selectedLocation = useLocationStore((s) => s.selectedLocation);
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);

  const [plans, setPlans] = useState([]);
  const [activeSubs, setActiveSubs] = useState([]);
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [frequency, setFrequency] = useState("weekly");
  const [deliveryDay, setDeliveryDay] = useState("Saturday");
  const [deliverySlotLabel, setDeliverySlotLabel] = useState("6:00 AM – 9:00 AM");
  const [excludedItems, setExcludedItems] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [justActivated, setJustActivated] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      subscriptionService.getPlans(),
      subscriptionService.getActiveSubscriptions(),
    ])
      .then(([planList, currentSubs]) => {
        if (!active) return;
        setPlans(planList);
        setActiveSubs(currentSubs);
        if (planList[0]) setSelectedPlanId(planList[0].id);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Unable to load subscription plans."
        );
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey, userId]);

  const selectedPlan = plans.find((p) => p.id === selectedPlanId) ?? plans[0];

  const toggleExclusion = (item) => {
    setExcludedItems((prev) => {
      if (prev.includes(item)) return prev.filter((i) => i !== item);
      if (prev.length >= 2) return [...prev.slice(1), item];
      return [...prev, item];
    });
  };

  const handleActivateSubscription = async () => {
    if (!selectedPlan) return;
    if (!userId) {
      setActionError("Please sign in to activate a weekly subscription crate.");
      openAuthModal();
      return;
    }
    setSubmitting(true);
    setJustActivated(null);
    setActionError(null);
    try {
      const created = await subscriptionService.createSubscription({
        plan: selectedPlan,
        frequency,
        deliveryDay,
        deliverySlotLabel,
        excludedItems,
        addressLabel: selectedLocation?.area || "Hyderabad",
        pincode: selectedLocation?.pincode || "",
      });
      setActiveSubs((prev) => [created, ...prev]);
      setJustActivated(created.planName);
      setExcludedItems([]);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not start subscription.");
      if (err?.status === 401) openAuthModal();
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePause = async (id) => {
    try {
      const updated = await subscriptionService.toggleSubscriptionStatus(id);
      setActiveSubs(updated);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not update subscription.");
    }
  };

  const handleCancelSub = async (id) => {
    try {
      const updated = await subscriptionService.cancelSubscription(id);
      setActiveSubs(updated);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not cancel subscription.");
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="overflow-hidden rounded-3xl border border-[#D4DEC6] bg-[#EEF2E4]">
        <div className="grid grid-cols-1 items-center lg:grid-cols-12">
          <div className="order-2 min-w-0 p-5 sm:p-8 lg:order-1 lg:col-span-7 lg:p-10">
            <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-[#244D34] px-3 py-1 text-xs font-semibold text-[#FAF9F2]">
              <CalendarSync className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Weekly Vegetable Subscriptions</span>
            </span>
            <h1 className="mt-4 font-serif text-2xl font-semibold text-[#1B2A20] sm:text-4xl">
              Fresh Telangana harvest, curated for your week.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#435247] sm:text-base">
              Skip the weekly market run. Choose a curated crate size, exclude up to two vegetables you do not cook, and pause or resume deliveries anytime
              {selectedLocation ? ` for ${selectedLocation.area} (${selectedLocation.pincode}).` : "."}
            </p>
          </div>
          <div className="relative order-1 h-48 sm:h-64 lg:order-2 lg:col-span-5 lg:h-full">
            <img
              src="/images/banner-subscription.jpg"
              alt="Weekly organic farm box"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          <Skeleton className="h-96 rounded-3xl" />
          <Skeleton className="h-96 rounded-3xl" />
          <Skeleton className="h-96 rounded-3xl" />
        </div>
      ) : error ? (
        <div className="mt-8">
          <ErrorState message={error} onRetry={handleRetry} />
        </div>
      ) : (
        <>
          <section className="mt-10">
            <h2 className="font-serif text-2xl font-semibold text-[#1B2A20]">
              1. Pick your harvest crate
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {plans.map((plan) => {
                const isSelected = plan.id === selectedPlan?.id;
                const price =
                  frequency === "weekly" ? plan.weeklyPrice : plan.biweeklyPrice;

                return (
                  <div
                    key={plan.id}
                    onClick={() => {
                      setSelectedPlanId(plan.id);
                      setExcludedItems([]);
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedPlanId(plan.id);
                        setExcludedItems([]);
                      }
                    }}
                    className={`flex flex-col justify-between rounded-3xl border p-5 transition-all cursor-pointer ${isSelected
                      ? "border-[#244D34] bg-white ring-2 ring-[#244D34]/20 shadow-md"
                      : "border-[#E4E1D2] bg-white/80 hover:border-[#244D34]/40"
                      }`}
                  >
                    <div>
                      <div className="relative aspect-[16/11] overflow-hidden rounded-2xl bg-[#F4F2E8]">
                        <img
                          src={plan.image}
                          alt={plan.name}
                          className="h-full w-full object-cover"
                        />
                        {plan.badge && (
                          <span className="absolute left-3 top-3 rounded-full bg-[#244D34] px-3 py-1 text-xs font-semibold text-[#FAF9F2]">
                            {plan.badge}
                          </span>
                        )}
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2 text-xs font-semibold text-[#244D34]">
                        <span>{plan.weightEstimate}</span>
                        <span>Serves {plan.serves}</span>
                      </div>

                      <h3 className="mt-1 font-serif text-xl font-semibold text-[#1B2A20]">
                        {plan.name}
                      </h3>
                      <p className="mt-1 text-xs text-[#5B6960]">{plan.subtitle}</p>

                      <ul className="mt-4 space-y-1.5 text-xs text-[#435247]">
                        {plan.includedHighlights.map((hl) => (
                          <li key={hl} className="flex items-start gap-2">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#244D34]" />
                            <span>{hl}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#EFECE0] pt-4">
                      <div>
                        <span className="text-2xl font-bold text-[#1B2A20]">
                          {formatINR(price)}
                        </span>
                        <span className="ml-1 text-xs text-[#5B6960]">/ delivery</span>
                        <span className="ml-2 text-xs text-[#7B877E] line-through">
                          {formatINR(plan.mrp)}
                        </span>
                      </div>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${isSelected
                          ? "bg-[#244D34] text-[#FAF9F2]"
                          : "bg-[#E2EBD4] text-[#1E3E2A]"
                          }`}
                      >
                        {isSelected ? "Selected" : "Choose"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {selectedPlan && (
            <section className="mt-10 rounded-3xl border border-[#E4E1D2] bg-white p-6 sm:p-8">
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                <div className="space-y-6 lg:col-span-7">
                  <div>
                    <h2 className="font-serif text-2xl font-semibold text-[#1B2A20]">
                      2. Customize {selectedPlan.name}
                    </h2>
                    <p className="mt-1 text-sm text-[#5B6960]">
                      Set your cadence, delivery day, and up to 2 vegetables to swap out.
                    </p>
                  </div>

                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#5B6960]">
                      Delivery Frequency
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      {[
                        { id: "weekly", label: "Every Week (Best Price)" },
                        { id: "biweekly", label: "Every 2 Weeks" },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setFrequency(opt.id)}
                          className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${frequency === opt.id
                            ? "border-[#244D34] bg-[#244D34] text-[#FAF9F2]"
                            : "border-[#DDD9C8] bg-[#FAF9F2] text-[#435247]"
                            }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#5B6960]">
                        Preferred Day
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {DELIVERY_DAYS.map((day) => (
                          <button
                            key={day}
                            type="button"
                            onClick={() => setDeliveryDay(day)}
                            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold cursor-pointer ${deliveryDay === day
                              ? "border-[#244D34] bg-[#E2EBD4] text-[#193825]"
                              : "border-[#DDD9C8] bg-white text-[#435247]"
                              }`}
                          >
                            {day}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#5B6960]">
                        Time Window
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {DELIVERY_WINDOWS.map((win) => (
                          <button
                            key={win}
                            type="button"
                            onClick={() => setDeliverySlotLabel(win)}
                            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold cursor-pointer ${deliverySlotLabel === win
                              ? "border-[#244D34] bg-[#E2EBD4] text-[#193825]"
                              : "border-[#DDD9C8] bg-white text-[#435247]"
                              }`}
                          >
                            {win}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#5B6960]">
                        Vegetables to Skip (Up to 2)
                      </p>
                      <span className="text-xs text-[#244D34]">
                        {excludedItems.length}/2 selected
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {selectedPlan.exclusionOptions.map((item) => {
                        const skipped = excludedItems.includes(item);
                        return (
                          <button
                            key={item}
                            type="button"
                            onClick={() => toggleExclusion(item)}
                            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${skipped
                              ? "border-[#B43C2E] bg-[#FDF5F4] text-[#B43C2E]"
                              : "border-[#DDD9C8] bg-[#FAF9F2] text-[#435247] hover:border-[#244D34]/40"
                              }`}
                          >
                            {skipped ? `Skip: ${item}` : item}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-[#E4E1D2] bg-[#FAF9F2] p-5 lg:col-span-5">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#244D34]">
                      <Sprout className="h-4 w-4" />
                      This Week&apos;s Sample Basket
                    </div>
                    <ul className="mt-3 space-y-2 text-sm text-[#1B2A20]">
                      {selectedPlan.sampleBasket.map((item) => (
                        <li
                          key={item}
                          className="flex items-center gap-2 border-b border-[#EAE6D7] pb-1.5 last:border-b-0"
                        >
                          <Check className="h-3.5 w-3.5 text-[#244D34]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 border-t border-[#DDD9C8] pt-4">
                    <div className="flex items-baseline justify-between">
                      <span className="text-sm text-[#5B6960]">
                        {frequency === "weekly" ? "Weekly" : "Bi-weekly"} Rate
                      </span>
                      <span className="text-2xl font-bold text-[#1B2A20]">
                        {formatINR(
                          frequency === "weekly"
                            ? selectedPlan.weeklyPrice
                            : selectedPlan.biweeklyPrice
                        )}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#5B6960]">
                      {selectedLocation
                        ? `Delivering to ${selectedLocation.area} (${selectedLocation.pincode}) every `
                        : "Delivering every "}
                      {deliveryDay} · {deliverySlotLabel}
                    </p>

                    {justActivated && (
                      <div className="mt-3 flex items-center gap-2 rounded-xl bg-[#E2EBD4] p-3 text-xs font-semibold text-[#1E3E2A]">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>{justActivated} subscription activated!</span>
                      </div>
                    )}

                    {actionError && (
                      <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                        {actionError}
                      </div>
                    )}

                    <Button
                      size="lg"
                      onClick={handleActivateSubscription}
                      disabled={submitting}
                      className="mt-4 w-full"
                    >
                      {submitting ? "Activating Plan..." : "Start This Subscription"}
                    </Button>
                  </div>
                </div>
              </div>
            </section>
          )}

          <section className="mt-12">
            <h2 className="font-serif text-2xl font-semibold text-[#1B2A20]">
              Your Active Plans ({activeSubs.length})
            </h2>
            {activeSubs.length === 0 ? (
              <p className="mt-2 text-sm text-[#5B6960]">
                You haven&apos;t activated a recurring vegetable box yet. Use the planner above to start one.
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                {activeSubs.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#E4E1D2] bg-white p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant={sub.status === "active" ? "sage" : "warning"}>
                          {sub.status === "active" ? "Active" : "Paused"}
                        </Badge>
                        <span className="text-sm font-bold text-[#1B2A20]">
                          {formatINR(sub.pricePerDelivery)} / delivery
                        </span>
                      </div>
                      <h3 className="mt-2.5 font-serif text-lg font-semibold text-[#1B2A20]">
                        {sub.planName}
                      </h3>
                      <p className="mt-1 text-xs text-[#5B6960]">
                        {sub.frequency === "weekly" ? "Weekly" : "Every 2 Weeks"} · Every{" "}
                        {sub.deliveryDay} ({sub.deliverySlotLabel})
                      </p>
                      <p className="mt-1 text-xs text-[#244D34]">
                        Next Drop: {sub.nextDeliveryDate} · {sub.addressLabel} ({sub.pincode})
                      </p>
                      {sub.excludedItems.length > 0 && (
                        <p className="mt-2 text-xs text-[#5B6960]">
                          Swapped out: {sub.excludedItems.join(", ")}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex items-center gap-2 border-t border-[#EFECE0] pt-3">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleTogglePause(sub.id)}
                        className="gap-1.5"
                      >
                        {sub.status === "active" ? (
                          <>
                            <PauseCircle className="h-3.5 w-3.5" />
                            Pause Next Box
                          </>
                        ) : (
                          <>
                            <PlayCircle className="h-3.5 w-3.5" />
                            Resume Plan
                          </>
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleCancelSub(sub.id)}
                        className="gap-1 text-[#7B877E] hover:text-[#B43C2E]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Cancel
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

