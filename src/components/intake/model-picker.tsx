"use client";

/**
 * Model picker: Radix Popover + cmdk command list, grouped by provider
 * with per-1M price badges. Fully keyboard navigable (type to filter,
 * arrows + Enter to choose, Esc to close).
 */

import * as Popover from "@radix-ui/react-popover";
import { Command } from "cmdk";
import { Check, ChevronsUpDown } from "lucide-react";
import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { MODELS, PROVIDERS, getModel } from "@/lib/data/models";
import { cn } from "@/lib/utils";

export interface ModelPickerProps {
  value: string;
  onChange: (modelId: string) => void;
  id?: string;
  ariaLabel?: string;
  invalid?: boolean;
}

export function ModelPicker({ value, onChange, id, ariaLabel, invalid }: ModelPickerProps) {
  const [open, setOpen] = React.useState(false);
  const selected = getModel(value);

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          id={id}
          aria-label={ariaLabel ?? "Model you run today"}
          aria-haspopup="listbox"
          aria-expanded={open}
          data-invalid={invalid || undefined}
          className={cn(
            "flex min-h-11 w-full items-center justify-between gap-2 rounded-control border bg-card px-3 text-left text-base text-ink",
            invalid ? "border-dashed border-ink" : "border-line",
          )}
        >
          {selected ? (
            <span className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="truncate font-medium">{selected.name}</span>
              <Badge variant="neutral">{selected.providerLabel}</Badge>
              <span className="money text-xs text-muted">
                ${selected.inputPer1M}/1M in · ${selected.outputPer1M}/1M out
              </span>
            </span>
          ) : (
            <span className="text-muted">Pick the model you run today…</span>
          )}
          <ChevronsUpDown className="size-4 shrink-0 text-muted" aria-hidden />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          className="z-50 w-[min(92vw,30rem)] rounded-card border border-line bg-card p-2 text-ink shadow-xl"
        >
          <Command label="Choose a model" loop>
            <Command.Input
              placeholder="Search models or providers…"
              className="min-h-11 w-full rounded-control border border-line bg-paper px-3 text-base text-ink placeholder:text-muted"
            />
            <Command.List className="mt-2 max-h-80 overflow-y-auto">
              <Command.Empty className="px-3 py-6 text-sm text-muted">
                No model matches that search.
              </Command.Empty>
              {PROVIDERS.map((provider) => (
                <Command.Group
                  key={provider.id}
                  heading={provider.label}
                  className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-widest [&_[cmdk-group-heading]]:text-muted"
                >
                  {MODELS.filter((model) => model.provider === provider.id).map((model) => (
                    <Command.Item
                      key={model.id}
                      value={`${model.name} ${model.providerLabel} ${model.id}`}
                      onSelect={() => {
                        onChange(model.id);
                        setOpen(false);
                      }}
                      className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-control px-3 py-2 text-sm data-[selected=true]:bg-paper"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <Check
                          aria-hidden
                          className={cn(
                            "size-4 shrink-0 text-green",
                            model.id === value ? "opacity-100" : "opacity-0",
                          )}
                        />
                        <span className="truncate font-medium">{model.name}</span>
                        <Badge variant="tier">{model.familyTier}</Badge>
                      </span>
                      <span className="money shrink-0 text-xs text-muted">
                        ${model.inputPer1M} in · ${model.outputPer1M} out /1M
                      </span>
                    </Command.Item>
                  ))}
                </Command.Group>
              ))}
            </Command.List>
          </Command>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
