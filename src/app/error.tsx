"use client";

import { ErrorState } from "@/components/common/StateFeedback";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <ErrorState
        title="Something went wrong in the kitchen"
        message={error.message || "An unexpected error occurred while loading Hyd Organic."}
        onRetry={reset}
      />
    </div>
  );
}

