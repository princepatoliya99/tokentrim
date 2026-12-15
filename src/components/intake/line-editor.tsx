"use client";

/**
 * The workload-line editor, shared by the manual accordion (full form)
 * and the describe-mode review cards (compact form). Inferred fields
 * carry an InferredBadge; validation errors render inline and are
 * wired with aria-describedby.
 */

import * as Popover from "@radix-ui/react-popover";
import { AlignLeft, Bot, CircleHelp, Code2, MessageSquare, Search, Tags } from "lucide-react";
import * as React from "react";

import { lineErrors } from "@/components/intake/can-confirm";
import { InferredBadge } from "@/components/intake/inferred-badge";
import { ModelPicker } from "@/components/intake/model-picker";
import { Input, Label } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Slider } from "@/components/ui/slider";
import type { QualityRequirement, TaskType, WorkloadLineInput } from "@/lib/types";
import { cn } from "@/lib/utils";

export const TASK_OPTIONS: { value: TaskType; label: string; icon: typeof MessageSquare }[] = [
  { value: "chat", label: "Chat", icon: MessageSquare },
  { value: "classification-extraction", label: "Classify / extract", icon: Tags },
  { value: "summarisation", label: "Summarise", icon: AlignLeft },
  { value: "code-generation", label: "Code", icon: Code2 },
  { value: "rag-qa", label: "RAG Q&A", icon: Search },
  { value: "agentic-multi-step", label: "Agentic", icon: Bot },
];

export const QUALITY_OPTIONS: { value: QualityRequirement; label: string; hint: string }[] = [
  { value: "must-stay-frontier", label: "Frontier only", hint: "Top tier or nothing" },
  { value: "good-enough", label: "Good enough", hint: "Strong models qualify" },
  { value: "cheapest-that-works", label: "Cheapest that works", hint: "Efficient models qualify" },
];

const REQUEST_PRESETS = [1_000, 10_000, 40_000, 100_000, 1_000_000];
const TOKEN_PRESETS = [
  { label: "Short (500 / 150)", input: 500, output: 150 },
  { label: "Typical chat (1.5K / 450)", input: 1_500, output: 450 },
  { label: "Long doc (8K / 1K)", input: 8_000, output: 1_000 },
];

function FieldShell({
  label,
  htmlFor,
  inferred,
  error,
  errorId,
  children,
  hint,
}: {
  label: string;
  htmlFor?: string;
  inferred?: boolean;
  error?: string;
  errorId?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <Label htmlFor={htmlFor}>{label}</Label>
        {inferred && <InferredBadge fieldLabel={label} />}
      </div>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {error && (
        <p id={errorId} className="mt-1 text-sm font-medium">
          {error}
        </p>
      )}
    </div>
  );
}

/** Number input that tolerates being cleared while typing. */
function NumberField({
  id,
  value,
  onChange,
  errorId,
  invalid,
  suffix,
}: {
  id: string;
  value: number;
  onChange: (value: number) => void;
  errorId?: string;
  invalid?: boolean;
  suffix?: string;
}) {
  const [draft, setDraft] = React.useState<string | null>(null);
  return (
    <div className="relative">
      <Input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={draft ?? String(value)}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? errorId : undefined}
        className={cn("money", suffix && "pr-10")}
        onChange={(event) => {
          const raw = event.target.value.replace(/,/g, "");
          setDraft(raw);
          const parsed = Number(raw);
          if (raw.trim() !== "" && Number.isFinite(parsed)) onChange(parsed);
          else if (raw.trim() === "") onChange(0);
        }}
        onBlur={() => setDraft(null)}
      />
      {suffix && (
        <span
          aria-hidden
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted"
        >
          {suffix}
        </span>
      )}
    </div>
  );
}

function PercentField({
  id,
  label,
  hint,
  value,
  onChange,
  inferred,
  error,
}: {
  id: string;
  label: string;
  hint: string;
  value: number;
  onChange: (value: number) => void;
  inferred?: boolean;
  error?: string;
}) {
  const clamped = Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0));
  return (
    <FieldShell
      label={label}
      htmlFor={`${id}-number`}
      inferred={inferred}
      error={error}
      errorId={`${id}-error`}
      hint={hint}
    >
      <div className="flex items-center gap-3">
        <Slider
          aria-label={label}
          min={0}
          max={100}
          step={1}
          value={[clamped]}
          onValueChange={([next]) => {
            if (next !== undefined) onChange(next);
          }}
          className="flex-1"
        />
        <div className="w-24 shrink-0">
          <NumberField
            id={`${id}-number`}
            value={value}
            onChange={onChange}
            suffix="%"
            invalid={Boolean(error)}
            errorId={`${id}-error`}
          />
        </div>
      </div>
    </FieldShell>
  );
}

function HowDoIKnow() {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          className="inline-flex min-h-11 items-center gap-1 rounded-control px-2 text-sm font-medium text-green underline decoration-dotted underline-offset-4"
        >
          <CircleHelp className="size-4" aria-hidden />
          How do I know?
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          sideOffset={6}
          className="z-50 w-[min(92vw,24rem)] rounded-card border border-line bg-card p-4 text-sm text-ink shadow-xl"
        >
          <p className="font-medium">Estimating tokens</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
            <li>1,000 tokens ≈ 750 words of English.</li>
            <li>
              A support chat with a system prompt and retrieved context is often 1,000–2,000 input
              tokens and 200–500 output tokens.
            </li>
            <li>
              Check your provider usage dashboard for total tokens ÷ requests — that average is
              exactly what this form wants.
            </li>
            <li>Rough is fine: you can re-run the audit with tighter numbers.</li>
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export interface LineEditorProps {
  line: WorkloadLineInput;
  onChange: (patch: Partial<WorkloadLineInput>) => void;
  inferredFields?: string[];
  compact?: boolean;
  showErrors?: boolean;
}

export function LineEditor({
  line,
  onChange,
  inferredFields = [],
  compact = false,
  showErrors = false,
}: LineEditorProps) {
  const errors = showErrors ? lineErrors(line) : {};
  const inferred = (field: string) => inferredFields.includes(field);
  const uid = line.id.replace(/[^a-zA-Z0-9_-]/g, "-");

  return (
    <div className={cn("grid gap-5", compact ? "sm:grid-cols-2" : "sm:grid-cols-2")}>
      <FieldShell
        label="Workload name"
        htmlFor={`${uid}-label`}
        inferred={inferred("label")}
        error={errors.label}
        errorId={`${uid}-label-error`}
      >
        <Input
          id={`${uid}-label`}
          value={line.label}
          maxLength={120}
          aria-invalid={Boolean(errors.label) || undefined}
          aria-describedby={errors.label ? `${uid}-label-error` : undefined}
          onChange={(event) => onChange({ label: event.target.value })}
          placeholder="e.g. Customer support chat"
        />
      </FieldShell>

      <FieldShell
        label="Model you run today"
        htmlFor={`${uid}-model`}
        inferred={inferred("modelId") || inferred("modelName")}
        error={errors.modelId}
        errorId={`${uid}-model-error`}
      >
        <ModelPicker
          id={`${uid}-model`}
          value={line.modelId}
          invalid={Boolean(errors.modelId)}
          ariaLabel={`Model for ${line.label || "this workload"}`}
          onChange={(modelId) => onChange({ modelId })}
        />
      </FieldShell>

      <FieldShell
        label="Requests per month"
        htmlFor={`${uid}-requests`}
        inferred={inferred("requestsPerMonth")}
        error={errors.requestsPerMonth}
        errorId={`${uid}-requests-error`}
      >
        <NumberField
          id={`${uid}-requests`}
          value={line.requestsPerMonth}
          onChange={(requestsPerMonth) => onChange({ requestsPerMonth })}
          invalid={Boolean(errors.requestsPerMonth)}
          errorId={`${uid}-requests-error`}
        />
        {!compact && (
          <div className="mt-2 flex flex-wrap gap-1" aria-label="Request volume presets">
            {REQUEST_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onChange({ requestsPerMonth: preset })}
                aria-pressed={line.requestsPerMonth === preset}
                className={cn(
                  "min-h-11 rounded-control border px-3 font-mono text-xs",
                  line.requestsPerMonth === preset
                    ? "border-ink bg-ink text-paper"
                    : "border-line bg-paper text-muted hover:text-ink",
                )}
              >
                {preset >= 1_000_000 ? "1M" : `${preset / 1_000}K`}
              </button>
            ))}
          </div>
        )}
      </FieldShell>

      <div className="grid grid-cols-2 gap-3">
        <FieldShell
          label="Avg input tokens"
          htmlFor={`${uid}-input-tokens`}
          inferred={inferred("avgInputTokens")}
          error={errors.avgInputTokens}
          errorId={`${uid}-input-tokens-error`}
        >
          <NumberField
            id={`${uid}-input-tokens`}
            value={line.avgInputTokens}
            onChange={(avgInputTokens) => onChange({ avgInputTokens })}
            invalid={Boolean(errors.avgInputTokens)}
            errorId={`${uid}-input-tokens-error`}
          />
        </FieldShell>
        <FieldShell
          label="Avg output tokens"
          htmlFor={`${uid}-output-tokens`}
          inferred={inferred("avgOutputTokens")}
          error={errors.avgOutputTokens}
          errorId={`${uid}-output-tokens-error`}
        >
          <NumberField
            id={`${uid}-output-tokens`}
            value={line.avgOutputTokens}
            onChange={(avgOutputTokens) => onChange({ avgOutputTokens })}
            invalid={Boolean(errors.avgOutputTokens)}
            errorId={`${uid}-output-tokens-error`}
          />
        </FieldShell>
        {!compact && (
          <div className="col-span-2 flex flex-wrap items-center gap-1">
            {TOKEN_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  onChange({
                    avgInputTokens: preset.input,
                    avgOutputTokens: preset.output,
                  })
                }
                className="min-h-11 rounded-control border border-line bg-paper px-3 text-xs font-medium text-muted hover:text-ink"
              >
                {preset.label}
              </button>
            ))}
            <HowDoIKnow />
          </div>
        )}
      </div>

      <div className="sm:col-span-2">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium" id={`${uid}-task-label`}>
            Task type
          </span>
          {inferred("taskType") && <InferredBadge fieldLabel="Task type" />}
        </div>
        <div
          role="radiogroup"
          aria-labelledby={`${uid}-task-label`}
          className={cn("grid gap-2", compact ? "grid-cols-3" : "grid-cols-2 sm:grid-cols-3")}
        >
          {TASK_OPTIONS.map((option) => {
            const selected = line.taskType === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onChange({ taskType: option.value })}
                className={cn(
                  "flex min-h-11 items-center gap-2 rounded-control border px-3 py-2 text-left text-sm font-medium transition-colors",
                  selected
                    ? "border-ink bg-ink text-paper"
                    : "border-line bg-card text-muted hover:text-ink",
                )}
              >
                <option.icon className="size-4 shrink-0" aria-hidden />
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="sm:col-span-2">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium">Quality requirement</span>
          {inferred("quality") && <InferredBadge fieldLabel="Quality requirement" />}
        </div>
        <SegmentedControl
          label="Quality requirement"
          options={QUALITY_OPTIONS.map(({ value, label }) => ({ value, label }))}
          value={line.quality}
          onChange={(quality) => onChange({ quality })}
          className="w-full"
        />
        <p className="mt-1 text-xs text-muted">
          {QUALITY_OPTIONS.find((option) => option.value === line.quality)?.hint}. Only models
          clearing this bar are recommended.
        </p>
      </div>

      <PercentField
        id={`${uid}-prefix`}
        label="Repeated prefix share"
        hint="Share of input that is the same system prompt / context every request (caching)."
        value={line.prefixPercent}
        onChange={(prefixPercent) => onChange({ prefixPercent })}
        inferred={inferred("prefixPercent")}
        error={errors.prefixPercent}
      />
      <PercentField
        id={`${uid}-batch`}
        label="Can wait 24h (batch)"
        hint="Share of requests that can run in a batch window instead of real time."
        value={line.batchablePercent}
        onChange={(batchablePercent) => onChange({ batchablePercent })}
        inferred={inferred("batchablePercent")}
        error={errors.batchablePercent}
      />
    </div>
  );
}
