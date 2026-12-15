import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Button } from "./button";
import { ReceiptRow } from "./receipt";

describe("ReceiptRow", () => {
  it("shows old cost struck through and new cost highlighted", () => {
    render(<ReceiptRow label="You could pay" oldValue={6000} value={972.36} emphasis />);
    expect(screen.getByText("You could pay")).toBeInTheDocument();
    const old = screen.getByText("$6,000.00");
    expect(old.className).toContain("line-through");
    expect(screen.getByText("$972.36")).toBeInTheDocument();
  });
});

describe("Button", () => {
  it("renders an accessible primary button with 44px touch target", () => {
    render(<Button>Audit my LLM bill</Button>);
    const button = screen.getByRole("button", { name: "Audit my LLM bill" });
    expect(button.className).toContain("min-h-11");
  });
});
