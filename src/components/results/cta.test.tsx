import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ReportResult } from "@/lib/types";

const submitLead = vi.fn(async () => ({ ok: true }));
const submitNotify = vi.fn(async () => ({ ok: true }));

vi.mock("@/lib/api/client", () => ({
  createReport: vi.fn(async () => ({ id: "test-report", result: null, source: "api" })),
  submitLead: (...args: unknown[]) => submitLead(...(args as [])),
  submitNotify: (...args: unknown[]) => submitNotify(...(args as [])),
  trackEvent: vi.fn(),
}));

import { ctaBandForSaving } from "./cta";
import { CtaSection } from "./cta-section";

function resultWithSaving(savingMonthly: number): ReportResult {
  const currentMonthly = savingMonthly * 2 + 100;
  return {
    lines: [],
    currentMonthly,
    optimisedMonthly: currentMonthly - savingMonthly,
    selfServeMonthly: currentMonthly - savingMonthly,
    savingMonthly,
    annualSaving: savingMonthly * 12,
    savingPercent: (savingMonthly / currentMonthly) * 100,
    leverTotals: { downgrade: savingMonthly, routing: 0, caching: 0, batch: 0, committed: 0 },
    band: ctaBandForSaving(savingMonthly),
    warnings: [],
  };
}

beforeEach(() => {
  submitLead.mockClear();
  submitNotify.mockClear();
  delete process.env.NEXT_PUBLIC_METERLINE_BOOKING_URL;
});

describe("ctaBandForSaving thresholds", () => {
  it("is qualified only strictly above $1,000/month", () => {
    expect(ctaBandForSaving(1000)).toBe("mid");
    expect(ctaBandForSaving(1000.01)).toBe("qualified");
    expect(ctaBandForSaving(50_000)).toBe("qualified");
  });

  it("is mid from $50 to $1,000/month", () => {
    expect(ctaBandForSaving(50)).toBe("mid");
    expect(ctaBandForSaving(999.99)).toBe("mid");
  });

  it("is efficient below $50/month, including zero and negative", () => {
    expect(ctaBandForSaving(49.99)).toBe("efficient");
    expect(ctaBandForSaving(0)).toBe("efficient");
    expect(ctaBandForSaving(-10)).toBe("efficient");
  });
});

describe("CtaSection by band", () => {
  it("qualified: prominent Meterline book-a-call card, panel lead is meterline_call", async () => {
    render(<CtaSection result={resultWithSaving(2_500)} reportId="rpt_1" />);
    const book = screen.getByRole("button", { name: /book a call with meterline/i });
    fireEvent.click(book);

    fireEvent.change(screen.getByLabelText(/email \(required\)/i), {
      target: { value: "cto@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /request the call/i }));

    await waitFor(() => expect(submitLead).toHaveBeenCalledTimes(1));
    expect(submitLead).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "cto@example.com",
        leadType: "meterline_call",
        reportId: "rpt_1",
        website: "",
      }),
    );
    expect(await screen.findByText(/will be in touch/i)).toBeInTheDocument();
  });

  it("mid: email-the-report card, no book-a-call push", async () => {
    render(<CtaSection result={resultWithSaving(400)} reportId={null} />);
    expect(screen.queryByRole("button", { name: /book a call/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /email me this report/i }));
    fireEvent.change(screen.getByLabelText(/email \(required\)/i), {
      target: { value: "dev@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^email my report$/i }));

    await waitFor(() => expect(submitLead).toHaveBeenCalledTimes(1));
    expect(submitLead).toHaveBeenCalledWith(
      expect.objectContaining({ leadType: "save_report", website: "" }),
    );
  });

  it("efficient: honest already-efficient state with notify signup", async () => {
    render(<CtaSection result={resultWithSaving(12)} reportId="rpt_2" />);
    expect(screen.getByText(/already running lean/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /book a call/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /notify me about price drops/i }));
    fireEvent.change(screen.getByLabelText(/email \(required\)/i), {
      target: { value: "lean@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^notify me$/i }));

    await waitFor(() => expect(submitNotify).toHaveBeenCalledTimes(1));
    expect(submitNotify).toHaveBeenCalledWith(
      expect.objectContaining({ email: "lean@example.com", reportId: "rpt_2", website: "" }),
    );
    expect(submitLead).not.toHaveBeenCalled();
  });

  it("rejects an invalid email without submitting", async () => {
    render(<CtaSection result={resultWithSaving(400)} reportId={null} />);
    fireEvent.click(screen.getByRole("button", { name: /email me this report/i }));
    fireEvent.change(screen.getByLabelText(/email \(required\)/i), {
      target: { value: "not-an-email" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^email my report$/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/valid email/i);
    expect(submitLead).not.toHaveBeenCalled();
  });
});
