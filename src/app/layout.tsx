import type { Metadata } from "next";
import Link from "next/link";
import { Fraunces, Inter_Tight, JetBrains_Mono } from "next/font/google";

import { CommandPalette } from "@/components/shared/command-palette";
import { OfflineBanner } from "@/components/shared/offline-banner";
import { SampleButton } from "@/components/shared/sample-button";
import { SkipLink } from "@/components/shared/skip-link";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { LazyToaster } from "@/components/shared/lazy-toaster";
import { SITE_URL } from "@/lib/site";

import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-fraunces",
  display: "swap",
});

const interTight = Inter_Tight({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter-tight",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
  // Mono is for small labels/figures, not the LCP headline — don't preload
  // it ahead of Fraunces/Inter Tight.
  preload: false,
});

const SITE_TITLE = "TokenTrim — Find the cheapest model that still does the job";
const SITE_DESCRIPTION =
  "Free LLM bill audit: see what you spend today, which cheaper models meet your quality needs, and how much you could save. By Meterline.";
const OG_IMAGE = `${SITE_URL}/api/og/default`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    type: "website",
    url: SITE_URL,
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: SITE_TITLE }],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [OG_IMAGE],
  },
};

/** Runs before paint: stored theme, else OS preference. Prevents FOUC. */
const themeInitScript = `(function(){try{var t=localStorage.getItem("tokentrim-theme");if(t!=="light"&&t!=="dark"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";}document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme="light";}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className={`${fraunces.variable} ${interTight.variable} ${jetbrainsMono.variable}`}
    >
      <body className="paper-grain min-h-screen bg-paper text-ink">
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <SkipLink />
          <OfflineBanner />
          <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
            <Link prefetch={false} href="/" className="font-display text-2xl font-semibold tracking-tight">
              Token<span className="bg-lime px-1 text-on-lime">Trim</span>
            </Link>
            <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-2">
              <Link
                prefetch={false}
                href="/audit"
                className="flex min-h-11 items-center rounded-control px-3 text-sm font-medium text-muted hover:text-ink"
              >
                Audit
              </Link>
              <SampleButton className="hidden sm:flex" />
              <CommandPalette />
              <ThemeToggle />
            </nav>
          </header>
          <main id="main">{children}</main>
          <footer className="border-t border-line">
            <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 text-sm text-muted sm:px-6 md:grid-cols-[1fr_auto]">
              <div>
                <p className="font-display text-xl font-semibold text-ink">
                  Token<span className="bg-lime px-1 text-on-lime">Trim</span>
                </p>
                <p className="mt-2 max-w-md">
                  Find the cheapest model that still does the job. TokenTrim by Meterline — a
                  fictional company, built for the Credex Web Dev Intern assignment. Prices are
                  sourced and dated on every report; estimates, not quotes.
                </p>
              </div>
              <nav aria-label="Footer" className="flex gap-10">
                <div className="flex flex-col">
                  <span className="font-medium text-ink">Product</span>
                  <Link prefetch={false} href="/audit" className="flex min-h-11 items-center hover:text-ink">
                    Audit my LLM bill
                  </Link>
                  <Link prefetch={false} href="/results" className="flex min-h-11 items-center hover:text-ink">
                    My report
                  </Link>
                </div>
                <div className="flex flex-col">
                  <span className="font-medium text-ink">About</span>
                  <Link prefetch={false} href="/" className="flex min-h-11 items-center hover:text-ink">
                    Home
                  </Link>
                </div>
              </nav>
            </div>
            <div className="mx-auto w-full max-w-6xl px-4 pb-8 text-xs text-muted sm:px-6">
              Press{" "}
              <kbd className="rounded-[4px] border border-line bg-card px-1.5 font-mono">⌘K</kbd>{" "}
              anywhere for quick actions.
            </div>
          </footer>
          <LazyToaster />
      </body>
    </html>
  );
}
