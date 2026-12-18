import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

describe("cn utility", () => {
  it("merges conditional and conflicting Tailwind classes", () => {
    expect(cn("px-2 py-1", false && "hidden", "px-4")).toBe("py-1 px-4");
  });
});

describe("Button component", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders accessible button text and variant attributes", () => {
    render(<Button variant="outline">Inspect Report</Button>);
    const button = screen.getByRole("button", { name: "Inspect Report" });
    expect(button).toBeDefined();
    expect(button.getAttribute("data-slot")).toBe("button");
  });
});
