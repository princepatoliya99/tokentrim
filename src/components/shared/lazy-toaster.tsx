"use client";

import dynamic from "next/dynamic";
import * as React from "react";

// Toasts only appear after user actions; load sonner when the browser is
// idle so it never blocks first interaction.
const Toaster = dynamic(
  () => import("@/components/ui/toaster").then((mod) => mod.Toaster),
  { ssr: false },
);

export function LazyToaster() {
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => {
    const idle = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (idle.requestIdleCallback) {
      const id = idle.requestIdleCallback(() => setReady(true), { timeout: 3000 });
      return () => idle.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(() => setReady(true), 1500);
    return () => window.clearTimeout(id);
  }, []);
  return ready ? <Toaster /> : null;
}
