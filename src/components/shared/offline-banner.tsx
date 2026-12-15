"use client";

import { WifiOff } from "lucide-react";
import * as React from "react";

function subscribe(listener: () => void) {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

/**
 * Slim banner shown only while the browser reports itself offline.
 * Results already on screen keep working (the engine is client-side);
 * share links and email capture need a connection, and the banner says so.
 */
export function OfflineBanner() {
  const online = React.useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );

  if (online) return null;

  return (
    <div
      role="status"
      className="border-b border-line bg-ink px-4 py-2 text-center text-sm text-paper"
    >
      <span className="inline-flex items-center gap-2">
        <WifiOff className="size-4 shrink-0" aria-hidden />
        You&apos;re offline. Audits still calculate on this device; share links and email capture
        will work again once you reconnect.
      </span>
    </div>
  );
}
