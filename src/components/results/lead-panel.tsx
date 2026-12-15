"use client";

import { X } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import type { LeadType, SpendBand } from "@/lib/validation";
import { cn } from "@/lib/utils";

import { sendLead, sendNotify, track } from "./api-adapter";

/**
 * Slide-up email panel — deliberately not a modal wall: the report stays
 * visible above it, Esc / backdrop / close dismiss it, and only the email
 * is required. Company, role and spend band are optional context.
 * A hidden honeypot field (`website`) rides along empty for humans.
 */

export type LeadPanelMode = LeadType | "notify";

const COPY: Record<LeadPanelMode, { title: string; blurb: string; submit: string; done: string }> =
  {
    meterline_call: {
      title: "Book a call with Meterline",
      blurb:
        "Leave your email and Meterline will reach out to book a call about realising this saving — committed capacity included.",
      submit: "Request the call",
      done: "Meterline will be in touch to book your call.",
    },
    save_report: {
      title: "Email me this report",
      blurb: "We'll send this audit to your inbox so you can share it with your team.",
      submit: "Email my report",
      done: "Your report is on its way to your inbox.",
    },
    price_drop: {
      title: "Notify me about price drops",
      blurb: "We'll email you when a model in this report gets cheaper.",
      submit: "Notify me",
      done: "You're on the list for price-drop alerts.",
    },
    notify: {
      title: "Notify me about price drops",
      blurb:
        "You're already running efficiently. We'll email you when a model in this report gets cheaper, so you can squeeze further.",
      submit: "Notify me",
      done: "You're on the list for price-drop alerts.",
    },
  };

const SPEND_BAND_OPTIONS: { value: SpendBand; label: string }[] = [
  { value: "lt_500", label: "Under $500/month" },
  { value: "500_5k", label: "$500 – $5,000/month" },
  { value: "5k_50k", label: "$5,000 – $50,000/month" },
  { value: "gt_50k", label: "Over $50,000/month" },
  { value: "prefer_not_say", label: "Prefer not to say" },
];

export interface LeadPanelProps {
  mode: LeadPanelMode | null;
  reportId: string | null;
  onClose: () => void;
}

export function LeadPanel({ mode, reportId, onClose }: LeadPanelProps) {
  const [mounted, setMounted] = React.useState(false);
  const [email, setEmail] = React.useState("");
  const [company, setCompany] = React.useState("");
  const [role, setRole] = React.useState("");
  const [spendBand, setSpendBand] = React.useState<SpendBand | "">("");
  const [website, setWebsite] = React.useState(""); // honeypot
  const [status, setStatus] = React.useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = React.useState<string | null>(null);
  const emailRef = React.useRef<HTMLInputElement>(null);
  const titleId = React.useId();

  const open = mode !== null;

  // Reset per-open state during render (React's adjust-state-on-prop-change
  // pattern) so reopening never flashes the previous success/error.
  const [prevMode, setPrevMode] = React.useState<LeadPanelMode | null>(null);
  if (mode !== prevMode) {
    setPrevMode(mode);
    setMounted(false);
    setStatus("idle");
    setError(null);
  }

  React.useEffect(() => {
    if (!open) return;
    // Next frame so the slide-up transition actually runs.
    const frame = requestAnimationFrame(() => setMounted(true));
    const focusTimer = window.setTimeout(() => emailRef.current?.focus(), 60);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, mode, onClose]);

  if (!open || !mode) return null;
  const copy = COPY[mode];
  const isNotify = mode === "notify" || mode === "price_drop";

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("Enter a valid email address.");
      emailRef.current?.focus();
      return;
    }
    setStatus("sending");
    setError(null);
    try {
      if (isNotify) {
        await sendNotify({ email: trimmed, reportId, website });
      } else {
        await sendLead({
          email: trimmed,
          company: company.trim() || undefined,
          role: role.trim() || undefined,
          spendBand: spendBand || undefined,
          leadType: mode as LeadType,
          reportId,
          website,
        });
      }
      track(isNotify ? "notify_subscribed" : `lead_submitted_${mode}`);
      setStatus("done");
    } catch {
      setStatus("error");
      setError("That didn't go through — check your connection and try again.");
    }
  }

  return (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        aria-label="Close panel"
        onClick={onClose}
        className={cn(
          "absolute inset-0 h-full w-full cursor-default bg-ink/40 transition-opacity duration-300",
          mounted ? "opacity-100" : "opacity-0",
        )}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          "absolute inset-x-0 bottom-0 mx-auto w-full max-w-2xl rounded-t-card border border-line bg-card p-6 text-ink shadow-xl transition-transform duration-300 ease-out sm:bottom-6 sm:rounded-card",
          mounted ? "translate-y-0" : "translate-y-full",
        )}
      >
        <button
          type="button"
          aria-label="Close panel"
          onClick={onClose}
          className="absolute right-3 top-3 flex size-11 items-center justify-center rounded-control text-muted hover:bg-line/50 hover:text-ink"
        >
          <X className="size-5" aria-hidden />
        </button>

        {status === "done" ? (
          <div className="py-4 text-center">
            <svg viewBox="0 0 64 64" className="mx-auto size-16" role="img" aria-label="Success">
              <circle
                cx="32"
                cy="32"
                r="29"
                fill="none"
                stroke="var(--lime)"
                strokeWidth="4"
                strokeDasharray="183"
                strokeDashoffset="183"
                style={{ animation: "tokentrim-draw 0.5s ease-out forwards" }}
              />
              <path
                d="M20 33 L29 42 L45 24"
                fill="none"
                stroke="var(--green)"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="40"
                strokeDashoffset="40"
                style={{ animation: "tokentrim-draw 0.4s ease-out 0.35s forwards" }}
              />
            </svg>
            <style>{`@keyframes tokentrim-draw { to { stroke-dashoffset: 0; } }`}</style>
            <h2 id={titleId} className="mt-4 font-display text-2xl">
              Done.
            </h2>
            <p className="mt-2 text-muted">{copy.done}</p>
            <Button className="mt-6" onClick={onClose}>
              Back to my report
            </Button>
          </div>
        ) : (
          <>
            <h2 id={titleId} className="pr-10 font-display text-2xl leading-tight">
              {copy.title}
            </h2>
            <p className="mt-2 text-sm text-muted">{copy.blurb}</p>

            <form onSubmit={onSubmit} noValidate className="mt-5 space-y-4">
              <div>
                <Label htmlFor="lead-email">Email (required)</Label>
                <Input
                  id="lead-email"
                  ref={emailRef}
                  type="email"
                  autoComplete="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  aria-invalid={error !== null}
                  aria-describedby={error ? "lead-error" : undefined}
                  className="mt-1"
                />
              </div>

              {!isNotify ? (
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <Label htmlFor="lead-company">Company (optional)</Label>
                    <Input
                      id="lead-company"
                      autoComplete="organization"
                      value={company}
                      onChange={(event) => setCompany(event.target.value)}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="lead-role">Role (optional)</Label>
                    <Input
                      id="lead-role"
                      autoComplete="organization-title"
                      value={role}
                      onChange={(event) => setRole(event.target.value)}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="lead-spend">Monthly LLM spend (optional)</Label>
                    <select
                      id="lead-spend"
                      value={spendBand}
                      onChange={(event) => setSpendBand(event.target.value as SpendBand | "")}
                      className="mt-1 min-h-11 w-full rounded-control border border-line bg-card px-3 text-base text-ink"
                    >
                      <option value="">Select a band</option>
                      {SPEND_BAND_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : null}

              {/* Honeypot: hidden from humans, tempting to bots. */}
              <div
                aria-hidden
                className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden"
              >
                <label htmlFor="lead-website">Website</label>
                <input
                  id="lead-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(event) => setWebsite(event.target.value)}
                />
              </div>

              {error ? (
                <p id="lead-error" role="alert" className="text-sm font-medium">
                  {error}
                </p>
              ) : null}

              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" size="lg" disabled={status === "sending"}>
                  {status === "sending" ? "Sending…" : copy.submit}
                </Button>
                <p className="text-xs text-muted">No spam, no obligation. Unsubscribe any time.</p>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
