import Link from "next/link";

import { Button } from "@/components/ui/button";
import { ReceiptCard, ReceiptRow } from "@/components/ui/receipt";

export default function NotFound() {
  return (
    <section className="mx-auto w-full max-w-xl px-4 py-20 sm:px-6">
      <ReceiptCard>
        <p className="font-mono text-xs uppercase tracking-widest text-muted">Error 404</p>
        <h1 className="mt-2 font-display text-4xl leading-tight">
          This line item doesn&apos;t exist.
        </h1>
        <div className="mt-5">
          <ReceiptRow label="Page requested" valueText="not found" />
          <ReceiptRow label="Saving found here" value={0} />
          <ReceiptRow label="Amount due" value={0} emphasis />
        </div>
        <p className="mt-4 text-sm text-muted">
          The page may have moved, or the link may be mistyped. The audit itself is very much still
          open — and press{" "}
          <kbd className="rounded-[4px] border border-line bg-paper px-1.5 font-mono text-xs">
            ⌘K
          </kbd>{" "}
          anywhere to jump around.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href="/audit">Audit my LLM bill</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/">Back to TokenTrim</Link>
          </Button>
        </div>
      </ReceiptCard>
    </section>
  );
}
