import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 cursor-pointer",
  {
    variants: {
      variant: {
        /** Signature CTA: electric lime, dark text (14.5:1). */
        primary: "bg-lime text-on-lime hover:brightness-95 border border-ink/20",
        ink: "bg-ink text-paper hover:opacity-90",
        outline: "border border-line bg-card text-ink hover:border-muted",
        ghost: "text-ink hover:bg-line/50",
      },
      size: {
        sm: "min-h-11 px-3 text-sm rounded-control",
        md: "min-h-11 px-5 text-base rounded-control",
        lg: "min-h-12 px-6 text-lg rounded-control",
        icon: "size-11 rounded-control",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        type={asChild ? undefined : (type ?? "button")}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { buttonVariants };
