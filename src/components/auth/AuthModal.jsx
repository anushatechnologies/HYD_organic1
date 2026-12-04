import { useState } from "react";
import { KeyRound, Leaf, Lock, UserPlus } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function AuthModal() {
  const {
    isAuthModalOpen,
    clerkFailed,
    closeAuthModal,
    signInWithPassword,
    verifySignInCode,
    signUpWithPassword,
    verifySignUpCode,
  } = useAuthStore();

  const hasPublishableKey = Boolean(
    import.meta.env.VITE_CLERK_PUBLISHABLE_KEY ||
    import.meta.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
  );

  const [mode, setMode] = useState("signin");
  const [pendingStep, setPendingStep] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function switchMode(nextMode) {
    setMode(nextMode);
    setPendingStep("");
    setCode("");
    setError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (pendingStep === "signin_code") {
        await verifySignInCode(code);
        return;
      }
      if (pendingStep === "signup_code") {
        await verifySignUpCode(code);
        return;
      }
      if (mode === "signup") {
        const res = await signUpWithPassword(email, password, fullName, phone);
        if (res?.status === "needs_verification") {
          setPendingStep("signup_code");
        }
      } else {
        const res = await signInWithPassword(email, password);
        if (res?.status === "needs_second_factor") {
          setPendingStep("signin_code");
        }
      }
    } catch (err) {
      setError(err?.message || "Authentication failed.");
    } finally {
      setBusy(false);
    }
  }

  const showForm = hasPublishableKey && !clerkFailed;

  return (
    <Dialog open={isAuthModalOpen} onOpenChange={(open) => !open && closeAuthModal()}>
      <DialogContent className="sm:max-w-md bg-[#FAF9F2]">
        <DialogHeader>
          <div className="mb-1 inline-flex w-fit items-center gap-1.5 rounded-full bg-[#E2EBD4] px-3 py-1 text-xs font-medium text-[#244D34]">
            <Leaf className="h-3.5 w-3.5" />
            Hyd Organic Account
          </div>
          <DialogTitle className="font-serif text-2xl text-[#193825]">
            {pendingStep
              ? "Verify Your Email"
              : mode === "signup"
                ? "Create Account"
                : "Sign In"}
          </DialogTitle>
          <DialogDescription>
            {clerkFailed
              ? "Your production Clerk key (pk_live_...) only runs on hydorganic.com. Open the deployed hydorganic.com site or add NEXT_PUBLIC_CLERK_DEV_PUBLISHABLE_KEY=pk_test_... in .env.local."
              : !hasPublishableKey
                ? "Add NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY to .env.local to enable customer sign in."
                : "Sign in with your Hyd Organic email and password."}
          </DialogDescription>
        </DialogHeader>

        {showForm ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            {!pendingStep && (
              <div className="grid grid-cols-2 rounded-xl border border-[#E4E1D2] bg-white p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => switchMode("signin")}
                  className={`rounded-lg py-2 transition ${mode === "signin"
                      ? "bg-[#244D34] text-white"
                      : "text-[#5B6960] hover:text-[#193825]"
                    }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => switchMode("signup")}
                  className={`rounded-lg py-2 transition ${mode === "signup"
                      ? "bg-[#244D34] text-white"
                      : "text-[#5B6960] hover:text-[#193825]"
                    }`}
                >
                  Create Account
                </button>
              </div>
            )}

            {pendingStep ? (
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                  6-Digit Code sent to {email}
                </label>
                <input
                  required
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="123456"
                  className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3.5 py-2.5 text-sm tracking-widest outline-none focus:border-[#244D34]"
                />
              </div>
            ) : (
              <>
                {mode === "signup" && (
                  <>
                    <div>
                      <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Your full name"
                        className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#244D34]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        required
                        autoComplete="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98490 12345"
                        className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#244D34]"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#244D34]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#5B6960]">
                    Password *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={mode === "signup" ? 8 : undefined}
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === "signup" ? "Minimum 8 characters" : "••••••••"}
                    className="w-full rounded-xl border border-[#DDD9C8] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#244D34]"
                  />
                </div>
              </>
            )}

            {error && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </p>
            )}

            <div className="flex gap-2 pt-1">
              {pendingStep && (
                <Button type="button" variant="outline" onClick={() => switchMode(mode)}>
                  Back
                </Button>
              )}
              <Button type="submit" disabled={busy} className="w-full gap-2">
                {pendingStep ? (
                  <KeyRound className="h-4 w-4" />
                ) : mode === "signup" ? (
                  <UserPlus className="h-4 w-4" />
                ) : (
                  <Lock className="h-4 w-4" />
                )}
                {busy
                  ? "Please wait..."
                  : pendingStep
                    ? "Verify & Continue"
                    : mode === "signup"
                      ? "Create Account"
                      : "Sign In"}
              </Button>
            </div>
          </form>
        ) : (
          <div className="flex justify-end pt-2">
            <Button type="button" onClick={closeAuthModal}>
              Close
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}