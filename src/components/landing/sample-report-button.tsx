"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { trackEvent } from "@/lib/api/client";
import { useAuditStore } from "@/lib/store/use-audit-store";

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
  const loadSample = useAuditStore((state) => state.loadSample);

  return (
    <Button
      variant={variant}
      size={size}
      onClick={() => {
        loadSample();
        trackEvent("sample_report_clicked", { from: "landing" });
        router.push("/results");
      }}
    >
      {label}
      <ArrowRight aria-hidden />
    </Button>
  );
}
