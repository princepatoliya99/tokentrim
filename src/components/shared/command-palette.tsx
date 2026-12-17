"use client";

import { Search } from "lucide-react";
import dynamic from "next/dynamic";
import * as React from "react";

// cmdk + dialog code loads only when the palette is first opened.
const CommandPaletteDialog = dynamic(
  () =>
    import("@/components/shared/command-palette-dialog").then(
      (mod) => mod.CommandPaletteDialog,
    ),
  { ssr: false },
);

/** Nav trigger + Cmd/Ctrl+K listener; dialog itself is code-split. */
export function CommandPalette() {
  const [open, setOpen] = React.useState(false);
  const [loaded, setLoaded] = React.useState(false);

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setLoaded(true);
        setOpen((value) => !value);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setLoaded(true);
          setOpen(true);
        }}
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
      {loaded ? <CommandPaletteDialog open={open} onOpenChange={setOpen} /> : null}
    </>
  );
}
