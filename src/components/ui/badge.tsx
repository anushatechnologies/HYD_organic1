import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "bg-[#244D34] text-[#FAF9F2]",
        sage: "bg-[#E2EBD4] text-[#1E3E2A]",
        cream: "bg-[#F3F0E3] text-[#435247] border border-[#E4E1D2]",
        discount: "bg-[#E2EBD4] text-[#193825] font-semibold",
        warning: "bg-[#F9EDDC] text-[#7D4918]",
        outline: "border border-[#244D34]/25 text-[#244D34] bg-white/80",
      },
    },
    defaultVariants: {
      variant: "sage",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };

