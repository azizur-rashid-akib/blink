import * as React from "react";
import { cn } from "@/lib/utils";

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.ComponentProps<"textarea">>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        "focus-ring min-h-28 w-full resize-none rounded-2xl border border-[hsl(var(--border)/0.82)] bg-[hsl(var(--surface-strong)/0.72)] px-4 py-3 text-sm text-[hsl(var(--foreground))] outline-none transition placeholder:text-[hsl(var(--muted)/0.65)]",
        className,
      )}
      {...props}
    />
  ),
);
Textarea.displayName = "Textarea";
