"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div className="glass max-w-md rounded-[2rem] p-8"><p className="text-xs font-bold uppercase tracking-[0.2em] text-[hsl(var(--accent))]">Blink paused</p><h1 className="mt-3 text-2xl font-black">Something went wrong.</h1><p className="mt-3 text-sm leading-6 text-[hsl(var(--muted))]">Your message history was not changed. Retry the last screen.</p><Button onClick={reset} className="mt-6">Try again</Button></div>
    </main>
  );
}
