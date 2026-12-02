"use client";

import { useState } from "react";
import { CheckCircle2, MapPin, Navigation, Search, XCircle } from "lucide-react";
import { HYDERABAD_LOCATIONS } from "@/data/locations";
import { locationService } from "@/services";
import { useLocationStore } from "@/store/useLocationStore";
import { ServiceableLocation } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export function LocationModal() {
  const {
    selectedLocation,
    isLocationModalOpen,
    closeLocationModal,
    setSelectedLocation,
  } = useLocationStore();

  const [pincodeInput, setPincodeInput] = useState("");
  const [checking, setChecking] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
    matched?: ServiceableLocation;
  } | null>(null);

  const handleCheckPincode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pincodeInput.trim()) return;
    setChecking(true);
    setFeedback(null);

    try {
      const result = await locationService.checkPincode(pincodeInput);
      if (result.serviceable && result.location) {
        setFeedback({
          type: "success",
          text: result.message,
          matched: result.location,
        });
      } else {
        setFeedback({
          type: "error",
          text: result.message,
        });
      }
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Enter a valid 6-digit Hyderabad pincode.",
      });
    } finally {
      setChecking(false);
    }
  };

  return (
    <Dialog open={isLocationModalOpen} onOpenChange={(open) => !open && closeLocationModal()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="mb-1 inline-flex w-fit items-center gap-1.5 rounded-full bg-[#E2EBD4] px-3 py-1 text-xs font-medium text-[#244D34]">
            <Navigation className="h-3.5 w-3.5" />
            Hyderabad &amp; Secunderabad
          </div>
          <DialogTitle>Choose your delivery location</DialogTitle>
          <DialogDescription>
            Check pincode availability for morning dawn-harvest slots and free delivery thresholds.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleCheckPincode} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B877E]" />
            <Input
              value={pincodeInput}
              onChange={(e) => setPincodeInput(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="Enter 6-digit pincode (e.g. 500033)"
              className="pl-9"
              inputMode="numeric"
              aria-label="Hyderabad delivery pincode"
            />
          </div>
          <Button type="submit" disabled={checking || pincodeInput.length < 6}>
            {checking ? "Checking..." : "Check"}
          </Button>
        </form>

        {feedback && (
          <div
            className={`rounded-xl border p-3 text-sm ${
              feedback.type === "success"
                ? "border-[#C5D8AF] bg-[#EDF4E4] text-[#1E3E2A]"
                : "border-[#E8C5C0] bg-[#FDF5F4] text-[#962E22]"
            }`}
          >
            <div className="flex items-start gap-2.5">
              {feedback.type === "success" ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#244D34]" />
              ) : (
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B43C2E]" />
              )}
              <div className="flex-1">
                <p className="font-medium">{feedback.text}</p>
                {feedback.matched && (
                  <Button
                    size="sm"
                    className="mt-2.5"
                    onClick={() => {
                      setSelectedLocation(feedback.matched!);
                      setFeedback(null);
                      setPincodeInput("");
                    }}
                  >
                    Deliver to {feedback.matched.area}
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}

        <div>
          <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#5B6960]">
            Popular Hyderabad Zones
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {HYDERABAD_LOCATIONS.map((loc) => {
              const isActive = selectedLocation.pincode === loc.pincode;
              return (
                <button
                  key={loc.pincode}
                  type="button"
                  onClick={() => setSelectedLocation(loc)}
                  className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                    isActive
                      ? "border-[#244D34] bg-[#E2EBD4]/60 shadow-xs"
                      : "border-[#E4E1D2] bg-white hover:border-[#244D34]/40 hover:bg-[#FAF9F2]"
                  }`}
                >
                  <MapPin
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      isActive ? "text-[#244D34]" : "text-[#7B877E]"
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-[#1B2A20]">
                        {loc.area}
                      </span>
                      <span className="shrink-0 text-xs font-medium text-[#244D34]">
                        {loc.pincode}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[#5B6960]">{loc.deliveryEta}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

