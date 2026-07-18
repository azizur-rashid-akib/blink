import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "focus-ring h-12 w-full rounded-2xl border border-[hsl(var(--border)/0.82)] bg-[hsl(var(--surface-strong)/0.72)] px-4 text-sm text-[hsl(var(--foreground))] shadow-inner outline-none transition placeholder:text-[hsl(var(--muted)/0.65)] hover:border-[hsl(var(--border))] disabled:opacity-50",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";
