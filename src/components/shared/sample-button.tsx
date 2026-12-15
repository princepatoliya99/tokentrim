"use client";

import { useRouter } from "next/navigation";

import { useAuditStore } from "@/lib/store/use-audit-store";
import { cn } from "@/lib/utils";

/** Nav "Sample" action: loads the sample workload and opens its report. */
export function SampleButton({ className }: { className?: string }) {
  const router = useRouter();
  const loadSample = useAuditStore((state) => state.loadSample);

  return (
    <button
      type="button"
      onClick={() => {
        loadSample();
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
