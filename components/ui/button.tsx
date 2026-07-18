import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "focus-ring inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl text-sm font-semibold transition-all duration-200 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]",
  {
    variants: {
      variant: {
        default:
          "bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))] shadow-[0_12px_32px_hsl(var(--accent)/0.24)] hover:brightness-110",
        secondary:
          "border border-[hsl(var(--border)/0.8)] bg-[hsl(var(--surface-soft)/0.72)] text-[hsl(var(--foreground))] hover:bg-[hsl(var(--surface-soft))]",
        ghost: "text-[hsl(var(--muted))] hover:bg-[hsl(var(--surface-soft)/0.7)] hover:text-[hsl(var(--foreground))]",
        danger: "bg-[hsl(var(--danger)/0.14)] text-[hsl(var(--danger))] hover:bg-[hsl(var(--danger)/0.22)]",
      },
      size: {
        default: "h-11 px-5",
        sm: "h-9 rounded-xl px-3",
        icon: "h-10 w-10 p-0",
        lg: "h-13 px-6 text-base",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size }), className)} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export { buttonVariants };
