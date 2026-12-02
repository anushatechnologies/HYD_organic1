import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#244D34] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF9F2] disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:scale-[0.98]",
  {
    variants: {
      variant: {
        default:
          "bg-[#244D34] text-[#FAF9F2] hover:bg-[#193825] shadow-sm",
        secondary:
          "bg-[#E2EBD4] text-[#1E3E2A] hover:bg-[#D3E1BE]",
        outline:
          "border border-[#244D34]/25 bg-white text-[#244D34] hover:bg-[#E2EBD4]/50 hover:border-[#244D34]",
        ghost:
          "text-[#244D34] hover:bg-[#E2EBD4]/60",
        destructive:
          "bg-[#B43C2E] text-white hover:bg-[#962E22]",
        link: "text-[#244D34] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-lg px-3 text-xs",
        lg: "h-12 rounded-xl px-6 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };

