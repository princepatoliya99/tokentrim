import { qualityBand } from "@/lib/engine";
import type { SavingBand } from "@/lib/types";

/**
 * Which call-to-action a report earns, by total monthly saving:
 *   qualified  > $1,000/mo — prominent Meterline book-a-call card
 *   mid        $50–$1,000/mo — email-the-report card
 *   efficient  < $50/mo — honest "already efficient" state + notify signup
 *
 * Delegates to the engine's `qualityBand` so the thresholds live in exactly
 * one place (QUALIFIED_SAVING_THRESHOLD / MID_SAVING_THRESHOLD).
 */
export function ctaBandForSaving(savingMonthly: number): SavingBand {
  return qualityBand(savingMonthly);
}
