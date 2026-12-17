import type { Metadata } from "next";

import { AuditClient } from "@/components/intake/audit-client";
import { TooltipProvider } from "@/components/ui/tooltip";

export const metadata: Metadata = {
  title: "Audit your LLM bill — TokenTrim",
  description:
    "Describe your LLM workload or fill it in line by line, review every number, and get an itemised savings report. Free, no signup, no API keys.",
};

export default function AuditPage() {
  return (
    <TooltipProvider delayDuration={200}>
      <AuditClient />
    </TooltipProvider>
  );
}
