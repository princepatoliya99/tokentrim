"use client";

import { toast } from "sonner";
import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  DrawerContent,
} from "@/components/ui/dialog";
import { Input, Label, Textarea } from "@/components/ui/input";
import { ReceiptCard, ReceiptRow } from "@/components/ui/receipt";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Slider } from "@/components/ui/slider";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { PRICE_SNAPSHOT_DATE } from "@/lib/data/models";

const swatches = [
  { name: "paper", varName: "--paper", hex: "#F6F3EC / #0E0E0C" },
  { name: "ink", varName: "--ink", hex: "#14130F / #F1EEE4" },
  { name: "muted", varName: "--muted", hex: "#6B675C" },
  { name: "line", varName: "--line", hex: "#E3DECF" },
  { name: "card", varName: "--card", hex: "#FFFDF8 / #171713" },
  { name: "lime (savings fill)", varName: "--lime", hex: "#C6F432" },
  { name: "green (savings text)", varName: "--green", hex: "#1F6B3A" },
  { name: "vermilion (spend today only)", varName: "--vermilion", hex: "#E8452C" },
] as const;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-line py-10">
      <h2 className="font-display text-3xl">{title}</h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}

export default function DesignPage() {
  const [quality, setQuality] = React.useState<"frontier" | "good" | "cheap">("good");
  const [prefix, setPrefix] = React.useState([60]);

  return (
    <TooltipProvider delayDuration={200}>
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
      <p className="font-mono text-sm uppercase tracking-widest text-green">Frontend Phase 1</p>
      <h1 className="mt-3 font-display text-5xl tracking-tight">
        The itemised receipt — design system
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-muted">
        Toggle the theme (top right) to check both palettes. Every component below is
        keyboard-operable; sample numbers are illustrative.
      </p>

      <Section title="Colour tokens">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {swatches.map((s) => (
            <li key={s.name} className="rounded-card border border-line bg-card p-3">
              <span
                aria-hidden
                className="block h-12 rounded-control border border-line"
                style={{ background: `var(${s.varName})` }}
              />
              <span className="mt-2 block text-sm font-medium">{s.name}</span>
              <span className="money block text-xs text-muted">{s.hex}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-muted">
          Rules: lime is a fill with dark text, never small text on paper (1.16:1). Savings text on
          light is deep green (5.88:1). Vermilion is only for &ldquo;what you spend today&rdquo;,
          large/bold or with a label (3.56:1 on paper, 4.89:1 on ink-black).
        </p>
      </Section>

      <Section title="Type">
        <p className="font-display text-6xl leading-none">
          $60,331 <span className="text-2xl text-muted">saved a year</span>
        </p>
        <p className="mt-4 font-display text-3xl">Fraunces for headlines and giant numbers</p>
        <p className="mt-2 max-w-2xl">
          Inter Tight for UI text. Body copy stays plain and specific — trust is the product, so the
          words show sources and assumptions.
        </p>
        <p className="money mt-3 text-lg">
          JetBrains Mono, tabular: $6,000.00 → $972.36 · 100,000 requests · 2,000 tokens
        </p>
      </Section>

      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => toast.success("Audit started (demo toast)")}>
            Audit my LLM bill
          </Button>
          <Button variant="ink">Book a call</Button>
          <Button variant="outline">See a sample report</Button>
          <Button variant="ghost">Reset</Button>
          <Button disabled>Calculating…</Button>
        </div>
      </Section>

      <Section title="Form controls">
        <div className="grid max-w-2xl gap-6">
          <div className="grid gap-2">
            <Label htmlFor="demo-email">Email (asked only after results)</Label>
            <Input id="demo-email" type="email" placeholder="you@company.com" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="demo-text">Describe your workload</Label>
            <Textarea
              id="demo-text"
              rows={3}
              maxLength={1500}
              placeholder="Support bot on a frontier model, 40k chats a month, long system prompt…"
            />
          </div>
          <div className="grid gap-2">
            <Label id="quality-label">Quality requirement</Label>
            <SegmentedControl
              label="Quality requirement"
              value={quality}
              onChange={setQuality}
              options={[
                { value: "frontier", label: "Must stay frontier" },
                { value: "good", label: "Good enough is fine" },
                { value: "cheap", label: "Cheapest that works" },
              ]}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="prefix-slider">
              Repeated prefix: <span className="money">{prefix[0]}%</span>
            </Label>
            <Slider
              id="prefix-slider"
              aria-label="Repeated prefix percentage"
              value={prefix}
              onValueChange={setPrefix}
              min={0}
              max={100}
              step={1}
            />
          </div>
        </div>
      </Section>

      <Section title="Badges">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="savings">Save 83.8%</Badge>
          <Badge variant="cost">Today $6,000/mo</Badge>
          <Badge variant="tier">T2 · strong</Badge>
          <Tooltip>
            <TooltipTrigger asChild>
              <button type="button" className="min-h-11">
                <Badge variant="inferred">inferred</Badge>
              </button>
            </TooltipTrigger>
            <TooltipContent>
              We guessed this from &ldquo;long system prompt&rdquo;. Edit if wrong.
            </TooltipContent>
          </Tooltip>
          <Badge>Price checked {PRICE_SNAPSHOT_DATE}</Badge>
        </div>
      </Section>

      <Section title="Receipt (signature surface)">
        <div className="grid gap-6 lg:grid-cols-2">
          <ReceiptCard aria-label="Illustrative sample receipt">
            <p className="font-mono text-xs uppercase tracking-widest text-muted">
              Sample audit · illustrative
            </p>
            <h3 className="mt-2 font-display text-2xl">Support bot + nightly tagging</h3>
            <div className="mt-4">
              <ReceiptRow label="You pay today" oldValue={6000} value={6000} />
              <ReceiptRow label="Downgrade or routing" valueText="−$4,650.00" />
              <ReceiptRow label="Prompt caching" valueText="−$242.64" />
              <ReceiptRow label="Batch pricing" valueText="−$135.00" />
              <ReceiptRow label="You could pay" oldValue={6000} value={972.36} emphasis />
              <ReceiptRow label="Annual saving" value={60331.68} />
            </div>
          </ReceiptCard>
          <Card>
            <CardHeader>
              <CardTitle>Plain card</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted">
                Hairline border, one card radius (10px), one control radius (6px), 4px spacing
                scale. No gradients, no glass, no purple.
              </p>
            </CardContent>
          </Card>
        </div>
      </Section>

      <Section title="Dialog + drawer">
        <div className="flex flex-wrap gap-3">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">Open dialog</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogTitle>Book a call with Meterline</DialogTitle>
              <DialogDescription>
                Focus is trapped here; Esc closes and focus returns to the button.
              </DialogDescription>
              <Button className="mt-6">Continue (placeholder)</Button>
            </DialogContent>
          </Dialog>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">Open assumptions drawer</Button>
            </DialogTrigger>
            <DrawerContent>
              <DialogTitle>Assumptions</DialogTitle>
              <DialogDescription>
                Committed capacity: flat 20% off remaining list-price spend. Routing split, price
                snapshot date, and every source link live here in the real results page.
              </DialogDescription>
            </DrawerContent>
          </Dialog>
        </div>
      </Section>
    </div>
    </TooltipProvider>
  );
}
