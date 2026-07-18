"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, LoaderCircle, LockKeyhole, UserRound } from "lucide-react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authSchema } from "@/lib/validation";

type FormValues = z.input<typeof authSchema>;

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const router = useRouter();
  const [showPin, setShowPin] = useState(false);
  const isSignup = mode === "sign-up";
  const form = useForm<FormValues>({
    resolver: zodResolver(authSchema),
    defaultValues: { username: "", pin: "" },
  });

  async function onSubmit(values: FormValues) {
    try {
      if (isSignup) {
        const response = await fetch("/api/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(values),
        });
        const data = (await response.json()) as { error?: string };
        if (!response.ok) throw new Error(data.error || "Could not create the account");
      }

      const result = await signIn("credentials", {
        username: values.username,
        pin: values.pin,
        redirect: false,
      });

      if (!result?.ok) {
        throw new Error(
          isSignup
            ? "Account created, but automatic sign-in failed. Sign in with your new credentials."
            : "Incorrect username or PIN",
        );
      }

      router.replace("/chats");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
    }
  }

  return (
    <section className="glass relative z-10 w-full max-w-md rounded-[2.25rem] p-6 sm:p-8">
      <Brand />
      <div className="mt-9">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-[hsl(var(--accent))]">
          {isSignup ? "Create your private space" : "Welcome back"}
        </p>
        <h1 className="mt-2 text-balance text-3xl font-black tracking-[-0.045em] sm:text-4xl">
          {isSignup ? "A username. A PIN. Nothing else." : "Back to your conversations."}
        </h1>
        <p className="mt-3 text-sm leading-6 text-[hsl(var(--muted))]">
          Text-only messaging with no email, phone number, media, or public profile.
        </p>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="mt-8 space-y-5" noValidate>
        <label className="block">
          <span className="mb-2 block text-xs font-bold uppercase tracking-[0.16em] text-[hsl(var(--muted))]">
            Username
          </span>
          <span className="relative block">
            <UserRound className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[hsl(var(--muted))]" />
            <Input
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={20}
              placeholder="alex_01"
              className="pl-11"
              {...form.register("username")}
            />
          </span>
          {form.formState.errors.username ? (
            <span className="mt-2 block text-xs text-[hsl(var(--danger))]">
              {form.formState.errors.username.message}
            </span>
          ) : null}
        </label>

        <label className="block">
          <span className="mb-2 block text-xs font-bold uppercase tracking-[0.16em] text-[hsl(var(--muted))]">
            PIN
          </span>
          <span className="relative block">
            <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[hsl(var(--muted))]" />
            <Input
              type={showPin ? "text" : "password"}
              inputMode="numeric"
              autoComplete={isSignup ? "new-password" : "current-password"}
              maxLength={8}
              placeholder="4–8 digits"
              className="pl-11 pr-12 tracking-[0.28em]"
              {...form.register("pin")}
            />
            <button
              type="button"
              onClick={() => setShowPin((value) => !value)}
              className="focus-ring absolute right-3 top-1/2 -translate-y-1/2 rounded-xl p-2 text-[hsl(var(--muted))] hover:text-[hsl(var(--foreground))]"
              aria-label={showPin ? "Hide PIN" : "Show PIN"}
            >
              {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </span>
          {form.formState.errors.pin ? (
            <span className="mt-2 block text-xs text-[hsl(var(--danger))]">
              {form.formState.errors.pin.message}
            </span>
          ) : null}
        </label>

        <Button type="submit" size="lg" className="w-full" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
          {isSignup ? "Create account" : "Sign in"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-[hsl(var(--muted))]">
        {isSignup ? "Already have a Blink account?" : "New to Blink?"}{" "}
        <Link
          href={isSignup ? "/sign-in" : "/sign-up"}
          className="font-bold text-[hsl(var(--foreground))] underline decoration-[hsl(var(--accent)/0.55)] underline-offset-4"
        >
          {isSignup ? "Sign in" : "Create one"}
        </Link>
      </p>

      <div className="mt-7 flex items-start gap-3 rounded-2xl border border-[hsl(var(--border)/0.65)] bg-[hsl(var(--surface-soft)/0.45)] p-4 text-xs leading-5 text-[hsl(var(--muted))]">
        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[hsl(var(--accent))] shadow-[0_0_14px_hsl(var(--accent))]" />
        Remember your PIN. Blink intentionally does not collect an email address or phone number for account recovery.
      </div>
    </section>
  );
}
