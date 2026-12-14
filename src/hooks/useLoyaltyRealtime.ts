"use client";

import { useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

type Audience = "customer" | "cashier" | "admin";

// Realtime events are invalidation hints, never authoritative business data.
export function useLoyaltyRealtime(
  audience: Audience,
  paused: boolean,
  refresh: () => void | Promise<void>
) {
  const refreshRef = useRef(refresh);
  const pausedRef = useRef(paused);
  const wakeRef = useRef<(() => void) | null>(null);

  useEffect(() => { refreshRef.current = refresh; }, [refresh]);
  useEffect(() => {
    pausedRef.current = paused;
    if (!paused) wakeRef.current?.();
  }, [paused]);

  useEffect(() => {
    const supabase = createClient();
    let disposed = false;
    let dirty = false;
    let running = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    function schedule() {
      if (disposed || pausedRef.current || running || !dirty || document.hidden || timer !== undefined) return;
      timer = setTimeout(async () => {
        timer = undefined;
        if (disposed || pausedRef.current || document.hidden || running || !dirty) return;
        dirty = false;
        running = true;
        try { await refreshRef.current(); }
        catch (error) { console.error("Loyalty refresh failed", error); }
        finally { running = false; schedule(); }
      }, 350);
    }
    function invalidate() { dirty = true; schedule(); }
    wakeRef.current = schedule;

    const channel = supabase.channel(`loyalty-${audience}-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "loyalty_refresh_events", filter: `audience=eq.${audience}` }, invalidate)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "loyalty_refresh_events", filter: "audience=eq.settings" }, invalidate)
      .subscribe(status => {
        if (status === "SUBSCRIBED") invalidate();
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") console.warn("Loyalty realtime:", status);
      });

    function onVisible() { if (!document.hidden) invalidate(); }
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", invalidate);
    // Recovery for missed events / disconnected sockets; only refresh visible tabs.
    const interval = setInterval(onVisible, 60000);
    return () => {
      disposed = true;
      wakeRef.current = null;
      if (timer !== undefined) clearTimeout(timer);
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", invalidate);
      void supabase.removeChannel(channel);
    };
  }, [audience]);
}
