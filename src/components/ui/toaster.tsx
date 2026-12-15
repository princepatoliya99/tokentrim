"use client";

import { Toaster as SonnerToaster } from "sonner";

/** Themed sonner toaster. Import `toast` from "sonner" to fire messages. */
export function Toaster() {
  return (
    <SonnerToaster
      position="bottom-center"
      toastOptions={{
        style: {
          background: "var(--card)",
          color: "var(--ink)",
          border: "1px solid var(--line)",
          borderRadius: "var(--radius-control)",
          fontFamily: "var(--font-sans)",
        },
      }}
    />
  );
}
