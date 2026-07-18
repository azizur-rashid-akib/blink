"use client";

import { useEffect } from "react";

export function usePresenceHeartbeat() {
  useEffect(() => {
    const heartbeat = () => {
      if (document.visibilityState !== "visible") return;
      void fetch("/api/presence/heartbeat", { method: "POST", keepalive: true });
    };

    heartbeat();
    const interval = window.setInterval(heartbeat, 45_000);
    window.addEventListener("focus", heartbeat);
    window.addEventListener("pagehide", heartbeat);
    document.addEventListener("visibilitychange", heartbeat);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", heartbeat);
      window.removeEventListener("pagehide", heartbeat);
      document.removeEventListener("visibilitychange", heartbeat);
    };
  }, []);
}
