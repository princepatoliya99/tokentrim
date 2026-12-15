"use client";

/**
 * Audit intake state, persisted to localStorage so a reload mid-audit
 * restores the user's lines exactly where they left them.
 *
 * Contract (other agents import these exact names):
 *   useAuditStore with state { lines, mode, describeText,
 *   inferredByLineId, reportId } and actions { setLines, updateLine,
 *   addLine, duplicateLine, removeLine, moveLine, setMode,
 *   setDescribeText, setInferred, setReportId, loadSample, resetAll }.
 * Persist key: "tokentrim-audit".
 */

import { nanoid } from "nanoid";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { WorkloadLineInput } from "@/lib/types";

import { SAMPLE_LINES, sampleDescribeText } from "./sample";

export type AuditMode = "describe" | "manual";
export type MoveDirection = -1 | 1 | "up" | "down";

/** Report request schema caps at 10 lines; the store enforces the same. */
export const MAX_LINES = 10;

export interface AuditState {
  lines: WorkloadLineInput[];
  mode: AuditMode;
  describeText: string;
  /** lineId -> field names the intake model guessed (badged in review). */
  inferredByLineId: Record<string, string[]>;
  reportId: string | null;

  setLines: (lines: WorkloadLineInput[]) => void;
  updateLine: (id: string, patch: Partial<WorkloadLineInput>) => void;
  addLine: () => void;
  duplicateLine: (id: string) => void;
  removeLine: (id: string) => void;
  moveLine: (id: string, dir: MoveDirection) => void;
  setMode: (mode: AuditMode) => void;
  setDescribeText: (text: string) => void;
  setInferred: (map: Record<string, string[]>) => void;
  setReportId: (id: string | null) => void;
  loadSample: () => void;
  resetAll: () => void;
}

/** One sensible starting line: a support chatbot on a flagship model. */
export function createDefaultLine(label = "Customer support chat"): WorkloadLineInput {
  return {
    id: nanoid(10),
    label,
    modelId: "claude-opus-5-5",
    requestsPerMonth: 20_000,
    avgInputTokens: 1_200,
    avgOutputTokens: 400,
    taskType: "chat",
    quality: "good-enough",
    prefixPercent: 60,
    batchablePercent: 0,
  };
}

function cloneLines(lines: WorkloadLineInput[]): WorkloadLineInput[] {
  return lines.map((line) => ({ ...line }));
}

function defaultState() {
  return {
    lines: [createDefaultLine()],
    mode: "describe" as AuditMode,
    describeText: "",
    inferredByLineId: {} as Record<string, string[]>,
    reportId: null as string | null,
  };
}

export const useAuditStore = create<AuditState>()(
  persist(
    (set, get) => ({
      ...defaultState(),

      setLines: (lines) =>
        set({
          lines: cloneLines(lines).slice(0, MAX_LINES),
          reportId: null,
        }),

      updateLine: (id, patch) =>
        set((state) => ({
          lines: state.lines.map((line) =>
            line.id === id ? { ...line, ...patch, id: line.id } : line,
          ),
          reportId: null,
        })),

      addLine: () => {
        const { lines } = get();
        if (lines.length >= MAX_LINES) return;
        set({
          lines: [...lines, createDefaultLine(`Workload ${lines.length + 1}`)],
          reportId: null,
        });
      },

      duplicateLine: (id) => {
        const { lines } = get();
        if (lines.length >= MAX_LINES) return;
        const index = lines.findIndex((line) => line.id === id);
        const source = lines[index];
        if (!source) return;
        const copy: WorkloadLineInput = {
          ...source,
          id: nanoid(10),
          label: `${source.label} (copy)`.slice(0, 120),
        };
        const next = [...lines];
        next.splice(index + 1, 0, copy);
        set({ lines: next, reportId: null });
      },

      removeLine: (id) =>
        set((state) => {
          const remaining = state.lines.filter((line) => line.id !== id);
          const inferredByLineId = { ...state.inferredByLineId };
          delete inferredByLineId[id];
          return {
            // Never leave the form with zero lines — reset to one fresh line.
            lines: remaining.length > 0 ? remaining : [createDefaultLine()],
            inferredByLineId,
            reportId: null,
          };
        }),

      moveLine: (id, dir) => {
        const delta = dir === "up" ? -1 : dir === "down" ? 1 : dir;
        const { lines } = get();
        const index = lines.findIndex((line) => line.id === id);
        const target = index + delta;
        if (index < 0 || target < 0 || target >= lines.length) return;
        const next = [...lines];
        const [moved] = next.splice(index, 1);
        if (!moved) return;
        next.splice(target, 0, moved);
        set({ lines: next });
      },

      setMode: (mode) => set({ mode }),
      setDescribeText: (describeText) => set({ describeText }),
      setInferred: (inferredByLineId) => set({ inferredByLineId: { ...inferredByLineId } }),
      setReportId: (reportId) => set({ reportId }),

      loadSample: () =>
        set({
          lines: cloneLines(SAMPLE_LINES),
          mode: "manual",
          describeText: sampleDescribeText,
          inferredByLineId: {},
          reportId: null,
        }),

      resetAll: () => set(defaultState()),
    }),
    {
      name: "tokentrim-audit",
      version: 1,
      partialize: (state) => ({
        lines: state.lines,
        mode: state.mode,
        describeText: state.describeText,
        inferredByLineId: state.inferredByLineId,
        reportId: state.reportId,
      }),
      // Guard against stale/corrupt persisted shapes from older builds.
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<AuditState>;
        const lines =
          Array.isArray(saved.lines) && saved.lines.length > 0
            ? cloneLines(saved.lines as WorkloadLineInput[]).slice(0, MAX_LINES)
            : current.lines;
        return {
          ...current,
          lines,
          mode: saved.mode === "manual" || saved.mode === "describe" ? saved.mode : current.mode,
          describeText: typeof saved.describeText === "string" ? saved.describeText : "",
          inferredByLineId:
            saved.inferredByLineId && typeof saved.inferredByLineId === "object"
              ? saved.inferredByLineId
              : {},
          reportId: typeof saved.reportId === "string" ? saved.reportId : null,
        };
      },
    },
  ),
);
