import { Leaf } from "lucide-react";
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
  const { isAuthModalOpen, clerkFailed, closeAuthModal } = useAuthStore();
  const hasPublishableKey = Boolean(
    import.meta.env.VITE_CLERK_PUBLISHABLE_KEY ||
      import.meta.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
  );

  return (
    <Dialog open={isAuthModalOpen} onOpenChange={(open) => !open && closeAuthModal()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="mb-1 inline-flex w-fit items-center gap-1.5 rounded-full bg-[#E2EBD4] px-3 py-1 text-xs font-medium text-[#244D34]">
            <Leaf className="h-3.5 w-3.5" />
            Hyd Organic Account
          </div>
          <DialogTitle>Sign in via Clerk</DialogTitle>
          <DialogDescription>
            {clerkFailed
              ? "Your production Clerk key (pk_live_...) only runs on hydorganic.com. Open the deployed hydorganic.com site or use a pk_test_ development key locally."
              : !hasPublishableKey
                ? "Add NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY to .env.local to enable customer sign in."
                : "Clerk authentication is loading. Please try again in a moment."}
          </DialogDescription>
        </DialogHeader>
        <div className="flex justify-end pt-2">
          <Button type="button" onClick={closeAuthModal}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
