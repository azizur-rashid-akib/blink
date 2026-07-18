import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center"><div><p className="text-7xl font-black tracking-[-0.08em] text-[hsl(var(--accent))]">404</p><h1 className="mt-3 text-2xl font-black">That page is gone.</h1><p className="mt-2 text-sm text-[hsl(var(--muted))]">Blink could not find the requested screen.</p><Button asChild className="mt-6"><Link href="/">Return to Blink</Link></Button></div></main>
  );
}
