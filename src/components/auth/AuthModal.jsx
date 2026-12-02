import { useState } from "react";
import { Leaf, Lock, Mail, Phone, User } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
    closeAuthModal,
    signInWithPassword,
    signUpWithPassword,
  } = useAuthStore();

  const [mode, setMode] = useState("signin");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);

    try {
      if (mode === "signin") {
        await signInWithPassword(email.trim(), password);
      } else {
        const res = await signUpWithPassword({
          email: email.trim(),
          password,
          fullName: fullName.trim(),
          phone: phone.trim(),
        });
        if (!res.session) {
          setNotice(
            "Account created! Please check your email inbox to confirm your address before signing in."
          );
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isAuthModalOpen} onOpenChange={(open) => !open && closeAuthModal()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="mb-1 inline-flex w-fit items-center gap-1.5 rounded-full bg-[#E2EBD4] px-3 py-1 text-xs font-medium text-[#244D34]">
            <Leaf className="h-3.5 w-3.5" />
            Hyd Organic Account
          </div>
          <DialogTitle>
            {mode === "signin" ? "Welcome back" : "Create your Hyderabad account"}
          </DialogTitle>
          <DialogDescription>
            Sync your saved Hyderabad addresses, weekly vegetable boxes, and order tracking across devices.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 rounded-xl bg-[#EFECE0] p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setError(null);
              setNotice(null);
            }}
            className={`rounded-lg py-2 transition-colors cursor-pointer ${
              mode === "signin" ? "bg-white text-[#244D34] shadow-xs" : "text-[#5B6960]"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setError(null);
              setNotice(null);
            }}
            className={`rounded-lg py-2 transition-colors cursor-pointer ${
              mode === "signup" ? "bg-white text-[#244D34] shadow-xs" : "text-[#5B6960]"
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === "signup" && (
            <>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#435247]">
                  Full Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B877E]" />
                  <Input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Ananya Reddy"
                    className="pl-9"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#435247]">
                  Mobile Number
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B877E]" />
                  <Input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98490 XXXXX"
                    className="pl-9"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#435247]">
              Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B877E]" />
              <Input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="pl-9"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#435247]">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B877E]" />
              <Input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="pl-9"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl bg-[#FDF5F4] p-2.5 text-xs text-[#B43C2E]">{error}</p>
          )}
          {notice && (
            <p className="rounded-xl bg-[#E2EBD4] p-2.5 text-xs text-[#1E3E2A]">{notice}</p>
          )}

          <Button type="submit" disabled={loading} className="w-full">
            {loading
              ? "Please wait..."
              : mode === "signin"
              ? "Sign In"
              : "Create Account"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

