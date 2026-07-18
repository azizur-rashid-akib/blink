"use client";

import { Bell, Check, LoaderCircle, LogOut, Moon, Shield, Sun, Trash2 } from "lucide-react";
import { signOut, useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { SessionUser, ThemeName } from "@/types/chat";

const themes: { value: ThemeName; label: string; swatch: string }[] = [
  { value: "MIDNIGHT", label: "Midnight Blue", swatch: "from-blue-500 to-cyan-400" },
  { value: "FOREST", label: "Forest", swatch: "from-emerald-500 to-lime-400" },
  { value: "AURORA", label: "Aurora", swatch: "from-fuchsia-500 to-teal-400" },
  { value: "OCEAN", label: "Ocean", swatch: "from-cyan-500 to-blue-500" },
  { value: "SUNSET", label: "Sunset", swatch: "from-orange-500 to-pink-500" },
  { value: "GRAPHITE", label: "Graphite", swatch: "from-zinc-400 to-zinc-600" },
  { value: "NEON", label: "Neon", swatch: "from-lime-400 to-fuchsia-500" },
  { value: "LAVENDER", label: "Lavender", swatch: "from-violet-400 to-pink-300" },
];

export function SettingsDialog({
  open,
  onOpenChange,
  user,
  onUserChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: SessionUser;
  onUserChange: (user: SessionUser) => void;
}) {
  const { update } = useSession();
  const [displayName, setDisplayName] = useState(user.displayName ?? "");
  const [bio, setBio] = useState(user.bio ?? "");
  const [theme, setTheme] = useState<ThemeName>(user.theme);
  const [appearance, setAppearance] = useState<"dark" | "light">("dark");
  const [saving, setSaving] = useState(false);
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [changingPin, setChangingPin] = useState(false);
  const [deletePin, setDeletePin] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("blink-appearance");
    setAppearance(stored === "light" ? "light" : "dark");
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function applyAppearance(value: "dark" | "light") {
    setAppearance(value);
    document.documentElement.dataset.appearance = value;
    localStorage.setItem("blink-appearance", value);
  }

  async function saveProfile() {
    setSaving(true);
    try {
      const response = await fetch("/api/settings/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName, bio, theme }),
      });
      const data = (await response.json()) as { error?: string; user?: SessionUser };
      if (!response.ok || !data.user) throw new Error(data.error || "Could not save profile");

      onUserChange(data.user);
      await update({ user: data.user });
      toast.success("Profile updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save profile");
    } finally {
      setSaving(false);
    }
  }

  async function changePin() {
    setChangingPin(true);
    try {
      const response = await fetch("/api/settings/pin", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPin, newPin }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not change PIN");
      setCurrentPin("");
      setNewPin("");
      toast.success("PIN changed");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not change PIN");
    } finally {
      setChangingPin(false);
    }
  }

  async function deleteAccount() {
    if (!window.confirm("Delete your Blink account and every conversation connected to it? This cannot be undone.")) return;
    setDeleting(true);
    try {
      const response = await fetch("/api/settings/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: deletePin }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not delete account");
      await signOut({ callbackUrl: "/sign-in" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete account");
      setDeleting(false);
    }
  }

  async function enableNotifications() {
    if (!("Notification" in window)) {
      toast.error("Desktop notifications are not supported by this browser");
      return;
    }
    const permission = await Notification.requestPermission();
    toast[permission === "granted" ? "success" : "error"](
      permission === "granted" ? "Desktop notifications enabled" : "Notification permission was not granted",
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Settings" description={`@${user.username} · joined ${new Date(user.createdAt).toLocaleDateString()}`}>
        <div className="space-y-8">
          <section>
            <h3 className="text-sm font-bold">Profile</h3>
            <div className="mt-3 space-y-3">
              <Input value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={50} placeholder="Display name (optional)" />
              <Textarea value={bio} onChange={(event) => setBio(event.target.value)} maxLength={160} placeholder="A short bio (optional)" />
              <p className="text-right text-xs text-[hsl(var(--muted))]">{bio.length}/160</p>
            </div>
          </section>

          <section>
            <h3 className="text-sm font-bold">Theme</h3>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {themes.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setTheme(item.value)}
                  className={cn(
                    "focus-ring relative rounded-2xl border p-3 text-left text-xs font-semibold transition hover:-translate-y-0.5",
                    theme === item.value
                      ? "border-[hsl(var(--accent))] bg-[hsl(var(--accent)/0.09)]"
                      : "border-[hsl(var(--border))] bg-[hsl(var(--surface-soft)/0.45)]",
                  )}
                >
                  <span className={cn("mb-3 block h-7 rounded-xl bg-gradient-to-r", item.swatch)} />
                  {item.label}
                  {theme === item.value ? <Check className="absolute right-2 top-2 h-3.5 w-3.5" /> : null}
                </button>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button type="button" variant={appearance === "dark" ? "secondary" : "ghost"} onClick={() => applyAppearance("dark")}>
                <Moon className="h-4 w-4" /> Dark
              </Button>
              <Button type="button" variant={appearance === "light" ? "secondary" : "ghost"} onClick={() => applyAppearance("light")}>
                <Sun className="h-4 w-4" /> Light
              </Button>
            </div>
            <Button onClick={saveProfile} disabled={saving} className="mt-4 w-full">
              {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null} Save profile
            </Button>
          </section>

          <section className="border-t pt-7">
            <h3 className="flex items-center gap-2 text-sm font-bold"><Shield className="h-4 w-4" /> Security</h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Input type="password" inputMode="numeric" maxLength={8} value={currentPin} onChange={(event) => setCurrentPin(event.target.value)} placeholder="Current PIN" />
              <Input type="password" inputMode="numeric" maxLength={8} value={newPin} onChange={(event) => setNewPin(event.target.value)} placeholder="New 4–8 digit PIN" />
            </div>
            <Button variant="secondary" onClick={changePin} disabled={changingPin || !currentPin || !newPin} className="mt-3 w-full">
              {changingPin ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null} Change PIN
            </Button>
          </section>

          <section className="border-t pt-7">
            <Button variant="secondary" onClick={enableNotifications} className="w-full">
              <Bell className="h-4 w-4" /> Enable desktop notifications
            </Button>
            <Button variant="ghost" onClick={() => signOut({ callbackUrl: "/sign-in" })} className="mt-2 w-full">
              <LogOut className="h-4 w-4" /> Log out
            </Button>
          </section>

          <section className="rounded-2xl border border-[hsl(var(--danger)/0.25)] bg-[hsl(var(--danger)/0.06)] p-4">
            <h3 className="flex items-center gap-2 text-sm font-bold text-[hsl(var(--danger))]"><Trash2 className="h-4 w-4" /> Delete account</h3>
            <p className="mt-2 text-xs leading-5 text-[hsl(var(--muted))]">This permanently removes your account and all conversations connected to it.</p>
            <Input type="password" inputMode="numeric" maxLength={8} value={deletePin} onChange={(event) => setDeletePin(event.target.value)} placeholder="Enter PIN to confirm" className="mt-3" />
            <Button variant="danger" onClick={deleteAccount} disabled={deleting || !deletePin} className="mt-3 w-full">
              {deleting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null} Delete account permanently
            </Button>
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}
