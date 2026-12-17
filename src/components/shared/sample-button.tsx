"use client";

import { useRouter } from "next/navigation";

import { cn } from "@/lib/utils";

/** Nav "Sample" action: loads the sample workload and opens its report.
 * The store (zustand+persist) loads on click, not in the initial bundle. */
export function SampleButton({ className }: { className?: string }) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={async () => {
        const { useAuditStore } = await import("@/lib/store/use-audit-store");
        useAuditStore.getState().loadSample();
        router.push("/results");
      }}
      className={cn(
        "flex min-h-11 items-center rounded-control px-3 text-sm font-medium text-muted hover:text-ink",
        className,
      )}
    >
      Sample
    </button>
  );
}
