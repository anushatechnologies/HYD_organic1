import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }) {
  return (
    <div
      className={cn("animate-pulse rounded-xl bg-[#EAE6D7]", className)}
      {...props}
    />
  );
}

export { Skeleton };

