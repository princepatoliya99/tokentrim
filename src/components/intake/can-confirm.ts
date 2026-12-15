import { getModel } from "@/lib/data/models";
import type { WorkloadLineInput } from "@/lib/types";
import { workloadLineSchema } from "@/lib/validation";

/**
 * Review gating: a set of lines may be confirmed/calculated only when
 * there is 1–10 of them, every line passes the shared Zod schema, and
 * every modelId exists in the registry (an unmapped intake model stays
 * "" and blocks confirmation until the user picks one — the engine
 * throws on unknown models, so this is a correctness gate, not polish).
 */
export function canConfirm(lines: readonly WorkloadLineInput[]): boolean {
  if (lines.length < 1 || lines.length > 10) return false;
  return lines.every(
    (line) => workloadLineSchema.safeParse(line).success && getModel(line.modelId) !== undefined,
  );
}

/** Per-line, per-field error messages for inline display. */
export function lineErrors(
  line: WorkloadLineInput,
): Partial<Record<keyof WorkloadLineInput, string>> {
  const errors: Partial<Record<keyof WorkloadLineInput, string>> = {};
  const parsed = workloadLineSchema.safeParse(line);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (typeof field === "string" && !(field in errors)) {
        errors[field as keyof WorkloadLineInput] = friendlyMessage(
          field as keyof WorkloadLineInput,
          issue.message,
        );
      }
    }
  }
  if (line.modelId && !getModel(line.modelId)) {
    errors.modelId = "Pick a model from the list.";
  }
  if (!line.modelId) {
    errors.modelId = "Pick the model you run today.";
  }
  return errors;
}

function friendlyMessage(field: keyof WorkloadLineInput, fallback: string): string {
  switch (field) {
    case "label":
      return "Give this workload a short name.";
    case "modelId":
      return "Pick the model you run today.";
    case "requestsPerMonth":
      return "Requests per month must be between 0 and 1,000,000,000.";
    case "avgInputTokens":
      return "Average input tokens must be between 0 and 2,000,000.";
    case "avgOutputTokens":
      return "Average output tokens must be between 0 and 2,000,000.";
    case "prefixPercent":
      return "Repeated-prefix share must be 0–100%.";
    case "batchablePercent":
      return "Batchable share must be 0–100%.";
    default:
      return fallback;
  }
}

/** Human blockers list, e.g. for the disabled Confirm button's helper text. */
export function confirmBlockers(lines: readonly WorkloadLineInput[]): string[] {
  const blockers: string[] = [];
  if (lines.length === 0) blockers.push("Add at least one workload line.");
  if (lines.length > 10) blockers.push("At most 10 workload lines per audit.");
  for (const line of lines) {
    const errors = lineErrors(line);
    const first = Object.values(errors)[0];
    if (first) blockers.push(`${line.label || "Untitled line"}: ${first}`);
  }
  return blockers;
}
