import { Link } from "react-router-dom";
import { Sprout } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center justify-center px-4 py-20 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E2EBD4] text-[#244D34]">
        <Sprout className="h-7 w-7" />
      </div>
      <h1 className="font-serif text-3xl font-semibold text-[#1B2A20]">
        We couldn&apos;t find that aisle
      </h1>
      <p className="mt-2 text-sm text-[#5B6960]">
        The harvest page or product you requested isn&apos;t available right now.
      </p>
      <div className="mt-6 flex gap-3">
        <Button asChild>
          <Link to="/">Return Home</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/shop">Browse Harvest</Link>
        </Button>
      </div>
    </div>
  );
}

