"use client";

import * as SliderPrimitive from "@radix-ui/react-slider";
import * as React from "react";

import { cn } from "@/lib/utils";

/** Radix slider styled to the receipt identity. Keyboard operable by default. */
export const Slider = React.forwardRef<
  React.ElementRef<typeof SliderPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root>
>(({ className, ...props }, ref) => (
  <SliderPrimitive.Root
    ref={ref}
    className={cn("relative flex min-h-11 w-full touch-none select-none items-center", className)}
    {...props}
  >
    <SliderPrimitive.Track className="relative h-1 w-full grow rounded-full bg-line">
      <SliderPrimitive.Range className="absolute h-full rounded-full bg-green" />
    </SliderPrimitive.Track>
    <SliderPrimitive.Thumb
      aria-label={props["aria-label"] ?? "Slider"}
      className="block size-6 rounded-full border-2 border-ink bg-lime shadow-sm transition-transform hover:scale-110"
    />
  </SliderPrimitive.Root>
));
Slider.displayName = "Slider";
