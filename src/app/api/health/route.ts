/**
 * GET /api/health — liveness + mode disclosure. `demoMode` is true
 * when intake falls back to the zero-key heuristic parser;
 * `storage` says whether reports persist in Supabase or memory.
 */

import { NextResponse } from "next/server";

import { env } from "@/lib/env";
import { currentIntakeMode } from "@/lib/llm/provider";
import { storageMode } from "@/lib/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const mode = currentIntakeMode();
  return NextResponse.json({
    ok: true,
    aiEnabled: env.AI_ENABLED,
    demoMode: mode === "demo",
    intakeMode: mode,
    storage: storageMode(),
    timestamp: new Date().toISOString(),
  });
}
