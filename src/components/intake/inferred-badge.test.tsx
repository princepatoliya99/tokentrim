import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";

import { InferredBadge } from "./inferred-badge";

describe("InferredBadge", () => {
  it("renders an accessible inferred marker naming the field", () => {
    render(
      <TooltipProvider>
        <InferredBadge fieldLabel="Requests per month" />
      </TooltipProvider>,
    );
    expect(screen.getByText("inferred")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /requests per month was inferred/i }),
    ).toBeInTheDocument();
  });
});
