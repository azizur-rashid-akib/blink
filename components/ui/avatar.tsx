import { cn, initials } from "@/lib/utils";

export function Avatar({
  name,
  size = "md",
  online = false,
  className,
}: {
  name: string;
  size?: "sm" | "md" | "lg" | "xl";
  online?: boolean;
  className?: string;
}) {
  const sizes = {
    sm: "h-9 w-9 text-xs",
    md: "h-11 w-11 text-sm",
    lg: "h-13 w-13 text-base",
    xl: "h-20 w-20 text-xl",
  };

  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      <span
        className={cn(
          "inline-flex items-center justify-center rounded-[1.1rem] border border-white/10 bg-gradient-to-br from-[hsl(var(--accent)/0.82)] to-[hsl(var(--accent-2)/0.65)] font-bold text-[hsl(var(--accent-foreground))] shadow-lg",
          sizes[size],
        )}
      >
        {initials(name) || "B"}
      </span>
      {online ? (
        <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-[3px] border-[hsl(var(--surface))] bg-[hsl(var(--success))]" />
      ) : null}
    </span>
  );
}
