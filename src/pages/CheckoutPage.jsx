import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Banknote,
  CheckCircle2,
  Clock,
  CreditCard,
  Edit3,
  MapPin,
  Plus,
  ShieldCheck,
  Smartphone,
  Trash2,
} from "lucide-react";
import { addressService, locationService, orderService } from "@/services";
import { computeCartTotals, useCartStore } from "@/store/useCartStore";
import { useLocationStore } from "@/store/useLocationStore";
import { useAuthStore } from "@/store/useAuthStore";
import { formatINR } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState, ErrorState } from "@/components/common/StateFeedback";
import { Skeleton } from "@/components/ui/skeleton";

const EMPTY_ADDR_FORM = {
  label: "Home",
  recipientName: "",
  phone: "",
  flatDoor: "",
  streetColony: "",
  landmark: "",
  pincode: "",
  isDefault: true,
};

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { items, catalogProducts, appliedPromo, clearCart } = useCartStore();
  const selectedLocation = useLocationStore((s) => s.selectedLocation);
  const setSelectedLocation = useLocationStore((s) => s.setSelectedLocation);
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [slots, setSlots] = useState([]);
  const [serviceableLocations, setServiceableLocations] = useState([]);
  const [selectedSlotId, setSelectedSlotId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("upi");

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [addrModalOpen, setAddrModalOpen] = useState(false);
  const [addrForm, setAddrForm] = useState(EMPTY_ADDR_FORM);
  const [addrError, setAddrError] = useState(null);
  const [savingAddr, setSavingAddr] = useState(false);

  const totals = computeCartTotals(items, selectedLocation, appliedPromo, catalogProducts);

  const handleRetryCheckout = () => {
    setLoading(true);
    setLoadError(null);
    setReloadKey((k) => k + 1);
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      addressService.getAddresses(),
      locationService.getDeliverySlots(),
      locationService.getServiceableLocations(),
    ])
      .then(([addrList, slotList, locList]) => {
        if (!active) return;
        setAddresses(addrList);
        const defaultAddr = addrList.find((a) => a.isDefault) ?? addrList[0];
        if (defaultAddr) setSelectedAddressId(defaultAddr.id);
        setSlots(slotList);
        setServiceableLocations(locList);
        if (slotList[1]) {
          setSelectedSlotId(slotList[1].id);
        } else if (slotList[0]) {
          setSelectedSlotId(slotList[0].id);
        }
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(
          err instanceof Error ? err.message : "Could not load checkout details."
        );
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey, userId]);

  const openNewAddressModal = () => {
    if (!userId) {
      openAuthModal();
      return;
    }
    setAddrError(null);
    setAddrForm({
      ...EMPTY_ADDR_FORM,
      pincode: selectedLocation?.pincode || serviceableLocations[0]?.pincode || "",
    });
    setAddrModalOpen(true);
  };

  const openEditAddressModal = (addr) => {
    setAddrError(null);
    setAddrForm({
      id: addr.id,
      label: addr.label,
      recipientName: addr.recipientName,
      phone: addr.phone,
      flatDoor: addr.flatDoor,
      streetColony: addr.streetColony,
      landmark: addr.landmark ?? "",
      pincode: addr.pincode,
      isDefault: addr.isDefault,
    });
    setAddrModalOpen(true);
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    if (!userId) {
      setAddrError("Please sign in to save a delivery address.");
      openAuthModal();
      return;
    }
    setSavingAddr(true);
    setAddrError(null);
    try {
      const matchedLoc =
        serviceableLocations.find((l) => l.pincode === addrForm.pincode) ??
        serviceableLocations[0];
      if (!matchedLoc) {
        setAddrError("No serviceable Hyderabad pincodes loaded.");
        return;
      }
      const updated = await addressService.saveAddress({
        id: addrForm.id,
        label: addrForm.label,
        recipientName: addrForm.recipientName.trim(),
        phone: addrForm.phone.trim(),
        flatDoor: addrForm.flatDoor.trim(),
        streetColony: addrForm.streetColony.trim(),
        landmark: addrForm.landmark.trim() || undefined,
        area: matchedLoc.area,
        city: "Hyderabad",
        pincode: matchedLoc.pincode,
        isDefault: addrForm.isDefault,
      });
      setAddresses(updated);
      const target = addrForm.id
        ? updated.find((a) => a.id === addrForm.id)
        : updated.find((a) => a.isDefault) ?? updated[updated.length - 1];
      if (target) setSelectedAddressId(target.id);
      setSelectedLocation(matchedLoc);
      setAddrModalOpen(false);
    } catch (err) {
      setAddrError(err instanceof Error ? err.message : "Could not save delivery address.");
      if (err?.status === 401) {
        openAuthModal();
      }
    } finally {
      setSavingAddr(false);
    }
  };

  const handleDeleteAddress = async (id) => {
    try {
      const updated = await addressService.deleteAddress(id);
      setAddresses(updated);
      if (selectedAddressId === id && updated[0]) {
        setSelectedAddressId(updated[0].id);
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not remove address.");
    }
  };

  const handlePlaceOrder = async () => {
    if (!userId) {
      setSubmitError("Please sign in before placing your order.");
      openAuthModal();
      return;
    }
    const selectedAddr = addresses.find((a) => a.id === selectedAddressId);
    const selectedSlot = slots.find((s) => s.id === selectedSlotId);
    if (!selectedAddr) {
      setSubmitError("Please select or add a Hyderabad delivery address.");
      return;
    }
    if (!selectedSlot) {
      setSubmitError("Please choose a preferred delivery slot.");
      return;
    }

    setPlacingOrder(true);
    setSubmitError(null);
    try {
      const createdOrder = await orderService.createOrder({
        items: totals.detailedItems.map(({ product, variant, quantity }) => ({
          productId: product.id,
          variantId: variant.id,
          slug: product.slug,
          name: product.name,
          image: product.images[0],
          weightLabel: variant.weightLabel,
          quantity,
          unitPrice: variant.price,
          mrp: variant.mrp,
        })),
        subtotal: totals.subtotal,
        itemSavings: totals.itemSavings,
        promoDiscount: totals.promoDiscount,
        promoCode: totals.promoDiscount > 0 ? appliedPromo?.code : undefined,
        deliveryFee: totals.deliveryFee,
        total: totals.grandTotal,
        address: selectedAddr,
        deliverySlot: selectedSlot,
        paymentMethod,
      });

      clearCart();
      navigate(`/orders/${createdOrder.id}?placed=1`);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not place order.");
      setPlacingOrder(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <Skeleton className="h-10 w-64" />
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <Skeleton className="h-48 w-full rounded-3xl" />
            <Skeleton className="h-44 w-full rounded-3xl" />
          </div>
          <Skeleton className="h-80 w-full rounded-3xl lg:col-span-4" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <ErrorState message={loadError} onRetry={handleRetryCheckout} />
      </div>
    );
  }

  if (totals.detailedItems.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <EmptyState
          title="Your basket is empty"
          description="Add fresh produce or pantry staples before checking out."
          actionLabel="Shop Today's Harvest"
          actionHref="/shop"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-[#E4E1D2] pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#244D34]">
          Hyderabad Express Checkout
        </p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-[#1B2A20]">
          Delivery &amp; Payment
        </h1>
      </div>

      <div className="mt-7 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="min-w-0 space-y-6 lg:col-span-8">
          <section className="rounded-3xl border border-[#E4E1D2] bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#244D34] text-xs font-bold text-[#FAF9F2]">
                  1
                </span>
                <h2 className="font-serif text-xl font-semibold text-[#1B2A20]">
                  Delivery Address
                </h2>
              </div>
              <Button variant="outline" size="sm" onClick={openNewAddressModal} className="gap-1.5">
                <Plus className="h-3.5 w-3.5" />
                Add New Address
              </Button>
            </div>

            {!userId ? (
              <div className="mt-4 rounded-2xl border border-[#C5D8AF] bg-[#EEF2E4] p-6 text-center">
                <p className="text-sm font-medium text-[#1E3E2A]">
                  Sign in to save your Hyderabad delivery address and complete checkout.
                </p>
                <Button onClick={openAuthModal} size="sm" className="mt-3">
                  Sign In to Continue
                </Button>
              </div>
            ) : addresses.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-[#DDD9C8] p-6 text-center">
                <p className="text-sm text-[#5B6960]">No saved Hyderabad addresses yet.</p>
                <Button onClick={openNewAddressModal} size="sm" className="mt-3">
                  Add Hyderabad Address
                </Button>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {addresses.map((addr) => {
                  const active = addr.id === selectedAddressId;
                  return (
                    <div
                      key={addr.id}
                      onClick={() => setSelectedAddressId(addr.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedAddressId(addr.id);
                        }
                      }}
                      className={`flex flex-col justify-between rounded-2xl border p-4 transition-all cursor-pointer ${
                        active
                          ? "border-[#244D34] bg-[#E2EBD4]/45 shadow-xs"
                          : "border-[#E4E1D2] bg-[#FAF9F2]/60 hover:border-[#244D34]/40"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-[#244D34] border border-[#E4E1D2]">
                            <MapPin className="h-3 w-3" />
                            {addr.label}
                          </span>
                          {active && <CheckCircle2 className="h-4 w-4 text-[#244D34]" />}
                        </div>
                        <p className="mt-2.5 text-sm font-semibold text-[#1B2A20]">
                          {addr.recipientName} · {addr.phone}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[#435247]">
                          {addr.flatDoor}, {addr.streetColony}
                          {addr.landmark ? `, ${addr.landmark}` : ""}
                        </p>
                        <p className="mt-0.5 text-xs font-medium text-[#244D34]">
                          {addr.area}, {addr.city} – {addr.pincode}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center gap-3 border-t border-[#E4E1D2]/70 pt-2.5 text-xs">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditAddressModal(addr);
                          }}
                          className="inline-flex items-center gap-1 font-medium text-[#244D34] hover:underline cursor-pointer"
                        >
                          <Edit3 className="h-3 w-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteAddress(addr.id);
                          }}
                          className="inline-flex items-center gap-1 font-medium text-[#7B877E] hover:text-[#B43C2E] cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" /> Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-3xl border border-[#E4E1D2] bg-white p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#244D34] text-xs font-bold text-[#FAF9F2]">
                2
              </span>
              <h2 className="font-serif text-xl font-semibold text-[#1B2A20]">
                Choose Delivery Slot
              </h2>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {slots.map((slot) => {
                const active = slot.id === selectedSlotId;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => setSelectedSlotId(slot.id)}
                    className={`flex items-start justify-between rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                      active
                        ? "border-[#244D34] bg-[#E2EBD4]/50 shadow-xs"
                        : "border-[#E4E1D2] bg-[#FAF9F2]/60 hover:border-[#244D34]/40"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#244D34]">
                          {slot.dayLabel}
                        </span>
                        <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-[#435247] border border-[#E4E1D2]">
                          {slot.tag}
                        </span>
                      </div>
                      <p className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-[#1B2A20]">
                        <Clock className="h-3.5 w-3.5 text-[#244D34]" />
                        {slot.timeRange}
                      </p>
                      <p className="mt-0.5 text-xs text-[#5B6960]">{slot.dateLabel}</p>
                    </div>
                    {active && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#244D34]" />}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-3xl border border-[#E4E1D2] bg-white p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#244D34] text-xs font-bold text-[#FAF9F2]">
                3
              </span>
              <h2 className="font-serif text-xl font-semibold text-[#1B2A20]">
                Payment Method
              </h2>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                {
                  id: "upi",
                  title: "UPI Apps",
                  desc: "GPay, PhonePe, Paytm UPI",
                  icon: Smartphone,
                },
                {
                  id: "card",
                  title: "Card",
                  desc: "Visa, Mastercard, RuPay",
                  icon: CreditCard,
                },
                {
                  id: "cod",
                  title: "Pay on Delivery",
                  desc: "UPI QR or Cash at doorstep",
                  icon: Banknote,
                },
              ].map((method) => {
                const Icon = method.icon;
                const active = paymentMethod === method.id;
                return (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => setPaymentMethod(method.id)}
                    className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                      active
                        ? "border-[#244D34] bg-[#E2EBD4]/50"
                        : "border-[#E4E1D2] bg-[#FAF9F2]/60 hover:border-[#244D34]/40"
                    }`}
                  >
                    <Icon className="h-5 w-5 text-[#244D34]" />
                    <p className="mt-2.5 text-sm font-semibold text-[#1B2A20]">
                      {method.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#5B6960]">{method.desc}</p>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <div className="min-w-0 lg:col-span-4">
          <div className="rounded-3xl border border-[#E4E1D2] bg-white p-5 sm:p-6 lg:sticky lg:top-32">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-[#1B2A20]">
                Order Review
              </h2>
              <Link to="/cart" className="text-xs font-semibold text-[#244D34] underline">
                Edit Cart
              </Link>
            </div>

            <div className="mt-4 max-h-60 space-y-2.5 overflow-y-auto pr-1">
              {totals.detailedItems.map(({ product, variant, quantity, lineTotal }) => (
                <div
                  key={`${product.id}-${variant.id}`}
                  className="flex items-center gap-3 text-sm"
                >
                  <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-[#F4F2E8]">
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-[#1B2A20]">{product.name}</p>
                    <p className="text-xs text-[#5B6960]">
                      {variant.weightLabel} × {quantity}
                    </p>
                  </div>
                  <span className="font-semibold text-[#1B2A20]">
                    {formatINR(lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-5 space-y-2 border-t border-[#EFECE0] pt-4 text-sm">
              <div className="flex justify-between text-[#5B6960]">
                <span>Subtotal</span>
                <span>{formatINR(totals.subtotal)}</span>
              </div>
              {totals.itemSavings > 0 && (
                <div className="flex justify-between text-xs font-medium text-[#244D34]">
                  <span>MRP Savings</span>
                  <span>−{formatINR(totals.itemSavings)}</span>
                </div>
              )}
              {totals.promoDiscount > 0 && (
                <div className="flex justify-between text-xs font-medium text-[#244D34]">
                  <span>Promo ({appliedPromo?.code})</span>
                  <span>−{formatINR(totals.promoDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#5B6960]">
                <span>Delivery</span>
                <span className="font-semibold text-[#244D34]">
                  {totals.deliveryFee === 0 ? "FREE" : formatINR(totals.deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#EFECE0] pt-3 text-lg font-bold text-[#1B2A20]">
                <span>Total Payable</span>
                <span>{formatINR(totals.grandTotal)}</span>
              </div>
            </div>

            {submitError && (
              <p className="mt-3 rounded-xl bg-[#FDF5F4] p-2.5 text-xs text-[#B43C2E]">
                {submitError}
              </p>
            )}

            <Button
              size="lg"
              disabled={placingOrder}
              onClick={handlePlaceOrder}
              className="mt-5 w-full"
            >
              {placingOrder
                ? "Confirming Harvest Order..."
                : `Place Order · ${formatINR(totals.grandTotal)}`}
            </Button>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-[#5B6960]">
              <ShieldCheck className="h-4 w-4 text-[#244D34]" />
              Freshness checked before doorstep handover
            </p>
          </div>
        </div>
      </div>

      <Dialog open={addrModalOpen} onOpenChange={setAddrModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{addrForm.id ? "Edit Address" : "Add Hyderabad Address"}</DialogTitle>
            <DialogDescription>
              Saved addresses are stored locally for quick future orders.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveAddress} className="space-y-3.5">
            <div className="flex gap-2">
              {["Home", "Work", "Other"].map((lbl) => (
                <button
                  key={lbl}
                  type="button"
                  onClick={() => setAddrForm((prev) => ({ ...prev, label: lbl }))}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                    addrForm.label === lbl
                      ? "border-[#244D34] bg-[#244D34] text-[#FAF9F2]"
                      : "border-[#DDD9C8] bg-white text-[#435247]"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#435247]">
                  Full Name
                </label>
                <Input
                  required
                  value={addrForm.recipientName}
                  onChange={(e) =>
                    setAddrForm((p) => ({ ...p, recipientName: e.target.value }))
                  }
                  placeholder="e.g. Karthik Sharma"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#435247]">
                  Mobile Number
                </label>
                <Input
                  required
                  value={addrForm.phone}
                  onChange={(e) => setAddrForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="+91 98490 XXXXX"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#435247]">
                Flat / Villa / Building
              </label>
              <Input
                required
                value={addrForm.flatDoor}
                onChange={(e) => setAddrForm((p) => ({ ...p, flatDoor: e.target.value }))}
                placeholder="Flat 304, Palm Meadows"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#435247]">
                Street / Colony / Road
              </label>
              <Input
                required
                value={addrForm.streetColony}
                onChange={(e) =>
                  setAddrForm((p) => ({ ...p, streetColony: e.target.value }))
                }
                placeholder="Road No. 12, Banjara Hills"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#435247]">
                  Landmark (Optional)
                </label>
                <Input
                  value={addrForm.landmark}
                  onChange={(e) => setAddrForm((p) => ({ ...p, landmark: e.target.value }))}
                  placeholder="Near KBR Park Gate"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#435247]">
                  Hyderabad Area &amp; Pincode
                </label>
                <select
                  value={addrForm.pincode}
                  onChange={(e) => setAddrForm((p) => ({ ...p, pincode: e.target.value }))}
                  className="h-10 w-full rounded-xl border border-[#DDD9C8] bg-white px-3 text-sm text-[#1B2A20] focus:border-[#244D34] focus:outline-none"
                >
                  {serviceableLocations.map((loc) => (
                    <option key={loc.pincode} value={loc.pincode}>
                      {loc.area} ({loc.pincode})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-[#435247] cursor-pointer">
              <input
                type="checkbox"
                checked={addrForm.isDefault}
                onChange={(e) =>
                  setAddrForm((p) => ({ ...p, isDefault: e.target.checked }))
                }
                className="h-4 w-4 accent-[#244D34]"
              />
              Set as default Hyderabad address
            </label>

            {addrError && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {addrError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddrModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={savingAddr}>
                {savingAddr ? "Saving..." : "Save Address"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

