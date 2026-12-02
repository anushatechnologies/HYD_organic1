import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-10 w-full rounded-xl border border-[#DDD9C8] bg-white px-3.5 py-2 text-sm text-[#1B2A20] placeholder:text-[#7B877E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#244D34]/40 focus-visible:border-[#244D34] disabled:cursor-not-allowed disabled:opacity-50 transition-colors",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };

