"use client";

import { Command } from "cmdk";
import { Calculator, Copy, Home, Moon, Palette, ReceiptText, Search } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { useAuditStore } from "@/lib/store/use-audit-store";

/**
 * Cmd+K command palette: jump to the audit, home, design system, load the
 * sample report, toggle the theme, or copy the link when on a report.
 * The nav trigger is rendered here too, so layout only mounts one component.
 */

const itemClass =
  "flex min-h-11 cursor-pointer items-center gap-3 rounded-control px-3 text-sm text-ink data-[selected=true]:bg-line/60";

function toggleTheme() {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem("tokentrim-theme", next);
  } catch {
    /* storage unavailable — theme still applies for this session */
  }
  // Nudge ThemeToggle's external store to re-read the dataset.
  window.dispatchEvent(new Event("tokentrim-theme-change"));
}

export function CommandPalette() {
  const [open, setOpen] = React.useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const loadSample = useAuditStore((state) => state.loadSample);
  const onReport = pathname === "/results" || pathname.startsWith("/r/");

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  function run(action: () => void) {
    setOpen(false);
    action();
  }

  async function copyReportLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied", { description: window.location.href });
    } catch {
      toast.error("Couldn't copy the link in this browser.");
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open command palette"
        aria-keyshortcuts="Meta+K Control+K"
        className="flex min-h-11 items-center gap-2 rounded-control border border-line bg-card px-3 text-sm text-muted hover:border-muted hover:text-ink"
      >
        <Search className="size-4" aria-hidden />
        <span className="hidden sm:inline">Search</span>
        <kbd className="hidden rounded-[4px] border border-line bg-paper px-1.5 font-mono text-xs sm:inline">
          ⌘K
        </kbd>
      </button>

      <Command.Dialog
        open={open}
        onOpenChange={setOpen}
        label="Command palette"
        overlayClassName="fixed inset-0 z-50 bg-ink/50"
        contentClassName="fixed left-1/2 top-[18%] z-50 w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 rounded-card border border-line bg-card p-2 text-ink shadow-xl"
      >
        <Command.Input
          placeholder="Type a command…"
          className="min-h-11 w-full rounded-control border border-line bg-paper px-3 text-base text-ink placeholder:text-muted"
        />
        <Command.List className="mt-2 max-h-80 overflow-y-auto">
          <Command.Empty className="px-3 py-6 text-center text-sm text-muted">
            No matching command.
          </Command.Empty>
          <Command.Group
            heading="Go to"
            className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-widest [&_[cmdk-group-heading]]:text-muted"
          >
            <Command.Item className={itemClass} onSelect={() => run(() => router.push("/audit"))}>
              <Calculator className="size-4 shrink-0" aria-hidden /> Audit my LLM bill
            </Command.Item>
            <Command.Item
              className={itemClass}
              onSelect={() =>
                run(() => {
                  loadSample();
                  router.push("/results");
                })
              }
            >
              <ReceiptText className="size-4 shrink-0" aria-hidden /> Load sample report
            </Command.Item>
            <Command.Item className={itemClass} onSelect={() => run(() => router.push("/"))}>
              <Home className="size-4 shrink-0" aria-hidden /> Home
            </Command.Item>
            <Command.Item className={itemClass} onSelect={() => run(() => router.push("/design"))}>
              <Palette className="size-4 shrink-0" aria-hidden /> Design system
            </Command.Item>
          </Command.Group>
          <Command.Group
            heading="Actions"
            className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-widest [&_[cmdk-group-heading]]:text-muted"
          >
            <Command.Item className={itemClass} onSelect={() => run(toggleTheme)}>
              <Moon className="size-4 shrink-0" aria-hidden /> Toggle theme
            </Command.Item>
            {onReport ? (
              <Command.Item className={itemClass} onSelect={() => run(() => void copyReportLink())}>
                <Copy className="size-4 shrink-0" aria-hidden /> Copy report link
              </Command.Item>
            ) : null}
          </Command.Group>
        </Command.List>
      </Command.Dialog>
    </>
  );
}
