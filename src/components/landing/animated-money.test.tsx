import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AnimatedMoney } from "./animated-money";

describe("AnimatedMoney first paint", () => {
  it("renders the real value immediately, never $0.00", () => {
    render(<AnimatedMoney value={612.34} />);
    expect(screen.getByLabelText("$612.34")).toHaveTextContent("$612.34");
    expect(screen.queryByText("$0.00")).not.toBeInTheDocument();
  });
});
