"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";

/** Loads the sample workload into the store and jumps to its report. */
export function SampleReportButton({
  variant = "outline",
  size = "lg",
  label = "See a sample report",
}: {
  variant?: "primary" | "ink" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
  label?: string;
}) {
  const router = useRouter();

  return (
    <Button
      variant={variant}
      size={size}
      onClick={async () => {
        // Store + analytics load on click, keeping them out of first load.
        const [{ useAuditStore }, { trackEvent }] = await Promise.all([
          import("@/lib/store/use-audit-store"),
          import("@/lib/api/client"),
        ]);
        useAuditStore.getState().loadSample();
        trackEvent("sample_report_clicked", { from: "landing" });
        router.push("/results");
      }}
    >
      {label}
      <ArrowRight aria-hidden />
    </Button>
  );
}
