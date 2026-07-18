import { Zap } from "lucide-react";
import { cn } from "@/lib/utils";

export function Brand({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <span className="relative grid h-11 w-11 place-items-center overflow-hidden rounded-2xl bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))] shadow-[0_12px_30px_hsl(var(--accent)/0.28)]">
        <span className="absolute inset-0 bg-gradient-to-br from-white/25 to-transparent" />
        <Zap className="relative h-5 w-5 fill-current" />
      </span>
      {!compact ? (
        <span>
          <span className="block text-xl font-black tracking-[-0.04em]">Blink</span>
          <span className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-[hsl(var(--muted))]">
            text, privately
          </span>
        </span>
      ) : null}
    </div>
  );
}
