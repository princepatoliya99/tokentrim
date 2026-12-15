/**
 * Transactional email via Resend, when configured. Without
 * RESEND_API_KEY + EMAIL_FROM this is a structured-log no-op so demo
 * mode still completes the lead flow end-to-end. Email failure never
 * fails the lead save — callers surface it as a `warning` field.
 * Recipient addresses are never written to logs.
 */

import { Resend } from "resend";

import { env } from "@/lib/env";
import { logEvent } from "./http";

export interface SendResult {
  sent: boolean;
  /** "not_configured" in demo mode; an error summary on provider failure. */
  warning?: string;
}

export function emailConfigured(): boolean {
  return Boolean(env.RESEND_API_KEY && env.EMAIL_FROM);
}

async function send(to: string, subject: string, text: string, html: string): Promise<SendResult> {
  if (!emailConfigured()) {
    logEvent("info", "email_skipped_not_configured", { subject });
    return { sent: false, warning: "not_configured" };
  }
  try {
    const resend = new Resend(env.RESEND_API_KEY);
    const { error } = await resend.emails.send({
      from: env.EMAIL_FROM as string,
      to,
      subject,
      text,
      html,
    });
    if (error) {
      logEvent("warn", "email_send_failed", { message: error.message.slice(0, 200) });
      return { sent: false, warning: "email_failed" };
    }
    logEvent("info", "email_sent", { subject });
    return { sent: true };
  } catch (error) {
    logEvent("warn", "email_send_failed", {
      message: error instanceof Error ? error.message.slice(0, 200) : "unknown",
    });
    return { sent: false, warning: "email_failed" };
  }
}

/** "Your TokenTrim report" email with the public report link. */
export async function sendReportEmail(to: string, reportUrl: string | null): Promise<SendResult> {
  const linkLine = reportUrl
    ? `Your report: ${reportUrl}`
    : "Your report link will be available from the results page.";
  const linkHtml = reportUrl
    ? `<p><a href="${reportUrl}">Open your TokenTrim report</a></p>`
    : "<p>Your report link will be available from the results page.</p>";
  return send(
    to,
    "Your TokenTrim report",
    `Thanks for running a TokenTrim audit.\n\n${linkLine}\n\nTokenTrim finds the cheapest model that still does the job. Prices are a dated snapshot — re-check before you switch.\n\n— Meterline (fictional company, Credex Round 1 exercise)`,
    `<p>Thanks for running a TokenTrim audit.</p>${linkHtml}<p>TokenTrim finds the cheapest model that still does the job. Prices are a dated snapshot — re-check before you switch.</p><p>— Meterline (fictional company, Credex Round 1 exercise)</p>`,
  );
}

/** Price-drop notify confirmation. */
export async function sendNotifyEmail(to: string): Promise<SendResult> {
  return send(
    to,
    "You're on the TokenTrim price-drop list",
    "We'll email you when prices for the models in your report move enough to change the maths.\n\n— TokenTrim by Meterline (fictional company, Credex Round 1 exercise)",
    "<p>We'll email you when prices for the models in your report move enough to change the maths.</p><p>— TokenTrim by Meterline (fictional company, Credex Round 1 exercise)</p>",
  );
}
