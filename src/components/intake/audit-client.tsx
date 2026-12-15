"use client";

/**
 * /audit orchestration.
 *
 * Two intake paths, one destination:
 * - Describe: plain English -> runIntake -> MANDATORY review cards
 *   (inferred fields badged, everything editable) -> confirm.
 *   Any intake failure morphs to the manual form with the text kept.
 * - Fill-in: accordion line editor with a live estimated-spend receipt.
 * Both confirm through createReport (API, else local engine) and route
 * to /r/:id when the server saved the report, else /results.
 * State persists via the zustand store, so reload restores everything.
 */

import {
  ArrowDown,
  ArrowUp,
  Calculator,
  Check,
  ChevronDown,
  Copy,
  GripVertical,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { canConfirm, confirmBlockers } from "@/components/intake/can-confirm";
import { LineEditor } from "@/components/intake/line-editor";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/input";
import { ReceiptCard, ReceiptRow } from "@/components/ui/receipt";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { createReport, runIntake, trackEvent } from "@/lib/api/client";
import { getModel } from "@/lib/data/models";
import { baselineCost } from "@/lib/engine";
import { formatMoney } from "@/lib/format";
import { fadeOnly, fadeUp, stagger } from "@/lib/motion";
import { MAX_LINES, useAuditStore } from "@/lib/store/use-audit-store";
import type { WorkloadLineInput } from "@/lib/types";
import { cn } from "@/lib/utils";

const MAX_DESCRIBE_CHARS = 1500;

const EXAMPLES = [
  {
    label: "Support chatbot",
    text: "We run a customer support chatbot on Claude Opus 5.5, about 40,000 conversations a month. Each request sends roughly 1,500 input tokens, mostly the same system prompt and help-centre context, and gets back about 450 tokens.",
  },
  {
    label: "Nightly classification",
    text: "Every night we classify and tag around 200,000 support tickets with GPT-6.3 Astra. About 800 tokens in and 60 tokens out each, and they can wait until morning.",
  },
  {
    label: "RAG over docs",
    text: "Our docs assistant answers questions over retrieved passages using Gemini 4 Neon, roughly 25,000 questions a month at about 4,000 input tokens and 600 output tokens each. Answers need to stay high quality.",
  },
  {
    label: "Code generation",
    text: "An internal code-generation tool on Claude Sonnet 5.5 handles about 8,000 requests a month, around 3,000 tokens in and 900 tokens out. Quality matters more than price here.",
  },
] as const;

const EXTRACTING_MESSAGES = [
  "Reading your description…",
  "Identifying workload lines…",
  "Matching models to the registry…",
  "Flagging guesses for your review…",
] as const;

type Phase = "input" | "extracting" | "review";

function baselineFor(line: WorkloadLineInput): number | null {
  const model = getModel(line.modelId);
  return model ? baselineCost(line, model) : null;
}

export function AuditClient() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();

  const lines = useAuditStore((state) => state.lines);
  const mode = useAuditStore((state) => state.mode);
  const describeText = useAuditStore((state) => state.describeText);
  const inferredByLineId = useAuditStore((state) => state.inferredByLineId);
  const setLines = useAuditStore((state) => state.setLines);
  const updateLine = useAuditStore((state) => state.updateLine);
  const addLine = useAuditStore((state) => state.addLine);
  const duplicateLine = useAuditStore((state) => state.duplicateLine);
  const removeLine = useAuditStore((state) => state.removeLine);
  const moveLine = useAuditStore((state) => state.moveLine);
  const setMode = useAuditStore((state) => state.setMode);
  const setDescribeText = useAuditStore((state) => state.setDescribeText);
  const setInferred = useAuditStore((state) => state.setInferred);
  const setReportId = useAuditStore((state) => state.setReportId);
  const loadSample = useAuditStore((state) => state.loadSample);
  const resetAll = useAuditStore((state) => state.resetAll);

  // False during SSR/first paint, true after hydration — persisted store
  // values only render client-side, so there is no hydration mismatch.
  const mounted = React.useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  );
  const [phase, setPhase] = React.useState<Phase>("input");
  const [fallbackReason, setFallbackReason] = React.useState<string | null>(null);
  const [warnings, setWarnings] = React.useState<string[]>([]);
  const [isDemo, setIsDemo] = React.useState(false);
  const [calculating, setCalculating] = React.useState(false);
  const [showErrors, setShowErrors] = React.useState(false);
  const [resetOpen, setResetOpen] = React.useState(false);
  const [openLineId, setOpenLineId] = React.useState<string | null>(null);
  const [extractStep, setExtractStep] = React.useState(0);
  const [dragId, setDragId] = React.useState<string | null>(null);
  const typewriterRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    trackEvent("audit_started");
  }, []);

  React.useEffect(() => {
    if (phase !== "extracting") return;
    const timer = window.setInterval(
      () => setExtractStep((step) => (step + 1) % EXTRACTING_MESSAGES.length),
      900,
    );
    return () => window.clearInterval(timer);
  }, [phase]);

  React.useEffect(
    () => () => {
      if (typewriterRef.current !== null) window.clearInterval(typewriterRef.current);
    },
    [],
  );

  const totalBaseline = React.useMemo(
    () => lines.reduce((sum, line) => sum + (baselineFor(line) ?? 0), 0),
    [lines],
  );
  const valid = canConfirm(lines);
  const blockers = confirmBlockers(lines);
  const describeLength = describeText.length;
  const nearLimit = describeLength > MAX_DESCRIBE_CHARS * 0.9;
  const overLimit = describeLength > MAX_DESCRIBE_CHARS;

  function typeExample(text: string) {
    if (typewriterRef.current !== null) window.clearInterval(typewriterRef.current);
    if (reduceMotion) {
      setDescribeText(text);
      return;
    }
    setDescribeText("");
    let index = 0;
    typewriterRef.current = window.setInterval(() => {
      index += 6;
      setDescribeText(text.slice(0, index));
      if (index >= text.length && typewriterRef.current !== null) {
        window.clearInterval(typewriterRef.current);
        typewriterRef.current = null;
      }
    }, 16);
  }

  async function handleDescribeSubmit() {
    if (describeText.trim().length === 0 || overLimit || phase === "extracting") return;
    setPhase("extracting");
    setExtractStep(0);
    setFallbackReason(null);
    trackEvent("intake_submitted", { chars: describeLength });
    const [result] = await Promise.all([
      runIntake(describeText.trim()),
      new Promise((resolve) => window.setTimeout(resolve, 700)),
    ]);
    if (result.ok) {
      setLines(result.lines);
      setInferred(result.inferredByLineId);
      setWarnings(result.warnings);
      setIsDemo(result.demo === true);
      setShowErrors(true);
      setPhase("review");
      trackEvent("intake_extracted", { lines: result.lines.length, demo: result.demo === true });
    } else {
      // Morph to manual, keeping the user's text and existing lines.
      setFallbackReason(result.reason);
      setMode("manual");
      setPhase("input");
      trackEvent("intake_fallback_manual");
      toast.info("Switched to the fill-in form — your description is saved below.");
    }
  }

  async function handleCalculate(source: "manual" | "llm_assisted") {
    if (!valid) {
      setShowErrors(true);
      const firstInvalid = lines.find((line) => !canConfirm([line]));
      if (firstInvalid) setOpenLineId(firstInvalid.id);
      return;
    }
    setCalculating(true);
    trackEvent("report_calculate_clicked", { source, lines: lines.length });
    try {
      const { id, result, source: reportSource } = await createReport(lines, { source });
      setReportId(id);
      try {
        window.sessionStorage.setItem(
          "tokentrim-last-report",
          JSON.stringify({ id, result, source: reportSource }),
        );
      } catch {
        // Session storage is a convenience for /results, never required.
      }
      trackEvent("report_created", { source: reportSource, saved: id !== null });
      router.push(id ? `/r/${id}` : "/results");
    } catch {
      toast.error(
        "Something went wrong calculating your report. Your lines are saved — try again.",
      );
      setCalculating(false);
    }
  }

  function handleLoadSample() {
    loadSample();
    setPhase("input");
    setFallbackReason(null);
    setWarnings([]);
    setShowErrors(false);
    trackEvent("sample_loaded", { from: "audit" });
    toast.success("Sample workload loaded — tweak anything, then calculate.");
  }

  function handleReset() {
    resetAll();
    setPhase("input");
    setFallbackReason(null);
    setWarnings([]);
    setIsDemo(false);
    setShowErrors(false);
    setResetOpen(false);
    toast.success("Audit reset. Fresh receipt, clean slate.");
  }

  function handleDrop(targetId: string) {
    if (!dragId || dragId === targetId) return;
    const from = lines.findIndex((line) => line.id === dragId);
    const to = lines.findIndex((line) => line.id === targetId);
    if (from < 0 || to < 0) return;
    const next = [...lines];
    const [moved] = next.splice(from, 1);
    if (!moved) return;
    next.splice(to, 0, moved);
    setLines(next);
    setDragId(null);
  }

  if (!mounted) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6" aria-busy="true">
        <div className="h-10 w-72 rounded-control bg-line/60" />
        <div className="mt-6 h-64 rounded-card bg-line/40" />
        <p className="sr-only">Loading your saved audit…</p>
      </div>
    );
  }

  const spendPanel = (
    <ReceiptCard aria-label="Estimated spend today">
      <p className="font-mono text-xs uppercase tracking-widest text-muted">
        Estimated spend today
      </p>
      <div className="mt-3">
        {lines.map((line) => {
          const baseline = baselineFor(line);
          return (
            <ReceiptRow
              key={line.id}
              label={
                <span className="block max-w-[11rem] truncate">
                  {line.label || "Untitled workload"}
                </span>
              }
              valueText={baseline === null ? "pick a model" : formatMoney(baseline)}
            />
          );
        })}
        <ReceiptRow label="Total / month" value={totalBaseline} emphasis />
      </div>
      <p className="mt-3 text-xs leading-relaxed text-muted">
        List-price baseline from the model registry. The report prices every savings lever against
        this total.
      </p>
      {mode === "describe" && phase !== "review" ? (
        <p className="mt-4 text-sm text-muted">
          Describe your workload and review the extracted lines — then this receipt becomes your
          report.
        </p>
      ) : (
        <Button
          size="lg"
          className="mt-4 w-full"
          disabled={calculating || (phase === "review" && !valid)}
          onClick={() => void handleCalculate(mode === "describe" ? "llm_assisted" : "manual")}
        >
          {calculating ? (
            <>
              <Loader2 className="animate-spin" aria-hidden /> Calculating…
            </>
          ) : (
            <>
              <Calculator aria-hidden /> Calculate my savings
            </>
          )}
        </Button>
      )}
      {!valid && showErrors && mode === "manual" && (
        <div aria-live="polite" className="mt-3 text-sm">
          <p className="font-medium">Fix these first:</p>
          <ul className="mt-1 list-disc pl-5 text-muted">
            {blockers.slice(0, 4).map((blocker) => (
              <li key={blocker}>{blocker}</li>
            ))}
          </ul>
        </div>
      )}
    </ReceiptCard>
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-32 pt-10 sm:px-6 lg:pb-16">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-sm uppercase tracking-widest text-green">
            Free audit · no signup
          </p>
          <h1 className="mt-2 font-display text-4xl tracking-tight sm:text-5xl">
            Audit your LLM bill
          </h1>
          <p className="mt-3 max-w-xl text-lg text-muted">
            Describe your workload or fill it in line by line. You review every number before
            anything is calculated.
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={handleLoadSample}>
              <Sparkles aria-hidden /> Load sample
            </Button>
            <Button variant="ghost" onClick={() => setResetOpen(true)}>
              <RotateCcw aria-hidden /> Reset
            </Button>
          </div>
          <p className="inline-flex items-center gap-1 text-sm text-muted">
            <Check className="size-4 text-green" aria-hidden />
            Saved locally — restores on reload
          </p>
        </div>
      </div>

      {fallbackReason && (
        <motion.div
          role="alert"
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-6 rounded-card border border-dashed border-ink bg-card p-4"
        >
          <p className="flex items-start gap-2 font-medium">
            <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
            {fallbackReason}
          </p>
          {describeText.trim().length > 0 && (
            <details className="mt-2 text-sm text-muted">
              <summary className="min-h-11 cursor-pointer py-2 font-medium text-ink">
                Your description (kept)
              </summary>
              <p className="whitespace-pre-wrap">{describeText}</p>
            </details>
          )}
        </motion.div>
      )}

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div>
          <SegmentedControl
            label="Intake method"
            options={[
              { value: "describe", label: "Describe it" },
              { value: "manual", label: "Fill it in" },
            ]}
            value={mode}
            onChange={(next) => {
              setMode(next);
              if (phase === "review") setPhase("input");
            }}
            className="w-full max-w-md"
          />

          {mode === "describe" && phase !== "review" && (
            <section aria-labelledby="describe-heading" className="mt-6">
              <h2 id="describe-heading" className="sr-only">
                Describe your workload
              </h2>
              <div className="flex flex-wrap gap-2" aria-label="Example descriptions">
                {EXAMPLES.map((example) => (
                  <button
                    key={example.label}
                    type="button"
                    onClick={() => typeExample(example.text)}
                    className="min-h-11 rounded-control border border-line bg-card px-3 text-sm font-medium text-muted hover:text-ink"
                  >
                    {example.label}
                  </button>
                ))}
              </div>

              <div className="relative mt-4">
                <Textarea
                  aria-label="Describe your LLM workload"
                  aria-describedby="describe-counter describe-hint"
                  value={describeText}
                  disabled={phase === "extracting"}
                  rows={7}
                  placeholder="e.g. We run a support chatbot on Claude Opus, about 40,000 conversations a month, roughly 1,500 tokens in and 450 out. Nightly we also tag 200,000 tickets…"
                  className={cn(nearLimit && "border-dashed border-ink")}
                  onChange={(event) => setDescribeText(event.target.value)}
                  onKeyDown={(event) => {
                    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                      event.preventDefault();
                      void handleDescribeSubmit();
                    }
                  }}
                />
                <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                  <p id="describe-hint" className="text-sm text-muted">
                    Model, monthly volume, token sizes — rough numbers are fine.{" "}
                    <kbd className="rounded border border-line bg-card px-1 font-mono text-xs">
                      Ctrl/⌘ + Enter
                    </kbd>{" "}
                    to submit.
                  </p>
                  <span
                    id="describe-counter"
                    aria-live="polite"
                    className={cn(
                      "inline-flex items-center gap-2 font-mono text-xs",
                      nearLimit ? "font-bold text-ink" : "text-muted",
                    )}
                  >
                    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden>
                      <circle
                        cx="11"
                        cy="11"
                        r="9"
                        fill="none"
                        stroke="var(--line)"
                        strokeWidth="2.5"
                      />
                      <circle
                        cx="11"
                        cy="11"
                        r="9"
                        fill="none"
                        stroke={overLimit ? "var(--ink)" : "var(--green)"}
                        strokeWidth="2.5"
                        strokeDasharray={`${Math.min(1, describeLength / MAX_DESCRIBE_CHARS) * 56.5} 56.5`}
                        transform="rotate(-90 11 11)"
                      />
                    </svg>
                    {describeLength.toLocaleString()} / {MAX_DESCRIBE_CHARS.toLocaleString()}
                    {overLimit && " — too long, trim it down"}
                    {!overLimit && nearLimit && " — near the limit"}
                  </span>
                </div>
              </div>

              {phase === "extracting" ? (
                <div className="mt-6" aria-live="polite">
                  <p className="flex items-center gap-2 font-medium">
                    <Loader2 className="size-5 animate-spin text-green" aria-hidden />
                    {EXTRACTING_MESSAGES[extractStep]}
                  </p>
                  <div aria-hidden className="mt-4 space-y-3">
                    {[0, 1].map((index) => (
                      <div
                        key={index}
                        className="h-28 animate-pulse rounded-card border border-line bg-card p-4"
                      >
                        <div className="h-4 w-1/3 rounded bg-line/70" />
                        <div className="mt-3 h-4 w-2/3 rounded bg-line/50" />
                        <div className="mt-2 h-4 w-1/2 rounded bg-line/50" />
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <Button
                  size="lg"
                  className="mt-6"
                  disabled={describeText.trim().length === 0 || overLimit}
                  onClick={() => void handleDescribeSubmit()}
                >
                  <Sparkles aria-hidden /> Extract my workload lines
                </Button>
              )}
            </section>
          )}

          {mode === "describe" && phase === "review" && (
            <section aria-labelledby="review-heading" className="mt-6">
              <div className="flex flex-wrap items-center gap-3">
                <h2 id="review-heading" className="font-display text-3xl tracking-tight">
                  Check what we extracted
                </h2>
                {isDemo && <Badge variant="inferred">Demo extraction</Badge>}
              </div>
              <p className="mt-2 max-w-2xl text-muted">
                Nothing is calculated until you confirm. Fields marked{" "}
                <strong className="text-ink">inferred</strong> were guessed from your description —
                correct anything that looks off.
              </p>
              {warnings.length > 0 && (
                <div className="mt-4 rounded-card border border-dashed border-line bg-card p-4">
                  <p className="font-medium">Worth a look</p>
                  <ul className="mt-1 list-disc pl-5 text-muted">
                    {warnings.map((warning) => (
                      <li key={warning}>{warning}</li>
                    ))}
                  </ul>
                </div>
              )}

              <motion.div
                className="mt-6 space-y-4"
                initial="hidden"
                animate="show"
                variants={reduceMotion ? fadeOnly : stagger}
              >
                {lines.map((line) => (
                  <motion.div key={line.id} variants={reduceMotion ? fadeOnly : fadeUp}>
                    <Card className="p-5">
                      <div className="mb-4 flex items-start justify-between gap-3">
                        <h3 className="font-display text-xl">
                          {line.label || "Untitled workload"}
                        </h3>
                        {lines.length > 1 && (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Remove ${line.label || "this line"}`}
                            onClick={() => removeLine(line.id)}
                          >
                            <Trash2 aria-hidden />
                          </Button>
                        )}
                      </div>
                      <LineEditor
                        line={line}
                        compact
                        showErrors
                        inferredFields={inferredByLineId[line.id] ?? []}
                        onChange={(patch) => updateLine(line.id, patch)}
                      />
                    </Card>
                  </motion.div>
                ))}
              </motion.div>

              <div aria-live="polite" className="mt-6">
                {!valid && (
                  <p className="text-sm text-muted">
                    <span className="font-medium text-ink">Before you can confirm:</span>{" "}
                    {blockers.join(" ")}
                  </p>
                )}
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                <Button
                  size="lg"
                  disabled={!valid || calculating}
                  onClick={() => void handleCalculate("llm_assisted")}
                >
                  {calculating ? (
                    <>
                      <Loader2 className="animate-spin" aria-hidden /> Calculating…
                    </>
                  ) : (
                    <>
                      <Calculator aria-hidden /> Confirm and calculate
                    </>
                  )}
                </Button>
                <Button variant="outline" size="lg" onClick={() => setPhase("input")}>
                  Back to description
                </Button>
              </div>
            </section>
          )}

          {mode === "manual" && (
            <section aria-labelledby="manual-heading" className="mt-6">
              <h2 id="manual-heading" className="sr-only">
                Fill in your workload lines
              </h2>
              <div className="space-y-3">
                {lines.map((line, index) => {
                  const open = (openLineId ?? lines[0]?.id) === line.id;
                  const baseline = baselineFor(line);
                  const model = getModel(line.modelId);
                  return (
                    <Card
                      key={line.id}
                      className={cn(dragId === line.id && "opacity-60")}
                      onDragOver={(event) => {
                        if (dragId) event.preventDefault();
                      }}
                      onDrop={() => handleDrop(line.id)}
                    >
                      <div className="flex items-center gap-1 p-2 sm:gap-2 sm:p-3">
                        <span
                          draggable
                          role="button"
                          tabIndex={-1}
                          aria-label={`Drag to reorder ${line.label || "line"}`}
                          title="Drag to reorder"
                          className="flex size-11 shrink-0 cursor-grab items-center justify-center rounded-control text-muted active:cursor-grabbing"
                          onDragStart={() => setDragId(line.id)}
                          onDragEnd={() => setDragId(null)}
                        >
                          <GripVertical className="size-5" aria-hidden />
                        </span>
                        <button
                          type="button"
                          aria-expanded={open}
                          aria-controls={`line-panel-${line.id}`}
                          onClick={() => setOpenLineId(open ? "" : line.id)}
                          className="flex min-h-11 min-w-0 flex-1 items-center justify-between gap-3 rounded-control px-2 text-left"
                        >
                          <span className="min-w-0">
                            <span className="block truncate font-medium">
                              {line.label || `Workload ${index + 1}`}
                            </span>
                            <span className="block truncate text-sm text-muted">
                              {model ? model.name : "No model picked"} ·{" "}
                              {line.requestsPerMonth.toLocaleString()} req/mo
                            </span>
                          </span>
                          <span className="flex shrink-0 items-center gap-2">
                            <span className="money text-sm font-semibold">
                              {baseline === null ? "—" : `${formatMoney(baseline)}/mo`}
                            </span>
                            <ChevronDown
                              aria-hidden
                              className={cn(
                                "size-5 text-muted transition-transform duration-200",
                                open && "rotate-180",
                              )}
                            />
                          </span>
                        </button>
                        <div className="hidden shrink-0 items-center sm:flex">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Move ${line.label || "line"} up`}
                            disabled={index === 0}
                            onClick={() => moveLine(line.id, -1)}
                          >
                            <ArrowUp aria-hidden />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Move ${line.label || "line"} down`}
                            disabled={index === lines.length - 1}
                            onClick={() => moveLine(line.id, 1)}
                          >
                            <ArrowDown aria-hidden />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Duplicate ${line.label || "line"}`}
                            disabled={lines.length >= MAX_LINES}
                            onClick={() => duplicateLine(line.id)}
                          >
                            <Copy aria-hidden />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Remove ${line.label || "line"}`}
                            onClick={() => removeLine(line.id)}
                          >
                            <Trash2 aria-hidden />
                          </Button>
                        </div>
                      </div>
                      {open && (
                        <div
                          id={`line-panel-${line.id}`}
                          className="border-t border-line p-4 sm:p-5"
                        >
                          <LineEditor
                            line={line}
                            showErrors={showErrors}
                            inferredFields={inferredByLineId[line.id] ?? []}
                            onChange={(patch) => updateLine(line.id, patch)}
                          />
                          <div className="mt-4 flex flex-wrap gap-2 sm:hidden">
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={index === 0}
                              onClick={() => moveLine(line.id, -1)}
                            >
                              <ArrowUp aria-hidden /> Move up
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={index === lines.length - 1}
                              onClick={() => moveLine(line.id, 1)}
                            >
                              <ArrowDown aria-hidden /> Move down
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={lines.length >= MAX_LINES}
                              onClick={() => duplicateLine(line.id)}
                            >
                              <Copy aria-hidden /> Duplicate
                            </Button>
                            <Button variant="outline" size="sm" onClick={() => removeLine(line.id)}>
                              <Trash2 aria-hidden /> Remove
                            </Button>
                          </div>
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>

              <Button
                variant="outline"
                className="mt-4"
                disabled={lines.length >= MAX_LINES}
                onClick={() => {
                  addLine();
                  const next = useAuditStore.getState().lines;
                  setOpenLineId(next[next.length - 1]?.id ?? null);
                }}
              >
                <Plus aria-hidden /> Add workload line
                {lines.length >= MAX_LINES && " (max 10)"}
              </Button>
            </section>
          )}
        </div>

        <aside className="hidden lg:sticky lg:top-6 lg:block">{spendPanel}</aside>
      </div>

      {/* Mobile bottom bar: live total + calculate, always reachable. */}
      {(mode === "manual" || phase === "review") && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card px-4 py-3 lg:hidden">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted">Estimated spend today</p>
              <p className="money text-lg font-semibold">{formatMoney(totalBaseline)}/mo</p>
            </div>
            <Button
              size="lg"
              disabled={calculating || (phase === "review" && !valid)}
              onClick={() =>
                void handleCalculate(
                  phase === "review" || mode === "describe" ? "llm_assisted" : "manual",
                )
              }
            >
              {calculating ? (
                <>
                  <Loader2 className="animate-spin" aria-hidden /> Calculating…
                </>
              ) : phase === "review" ? (
                "Confirm and calculate"
              ) : (
                "Calculate savings"
              )}
            </Button>
          </div>
        </div>
      )}

      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent>
          <DialogTitle>Reset this audit?</DialogTitle>
          <DialogDescription>
            This clears your workload lines, description, and saved report from this browser. It
            cannot be undone.
          </DialogDescription>
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <DialogClose asChild>
              <Button variant="outline">Keep my audit</Button>
            </DialogClose>
            <Button variant="ink" onClick={handleReset}>
              Yes, reset everything
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
