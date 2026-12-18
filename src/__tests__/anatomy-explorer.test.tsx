import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AnatomyExplorerView } from "@/components/visualization/anatomy-explorer-view";
import {
  ANATOMY_ORGANS,
  GUIDED_ANATOMY_TOUR,
  matchesOrganLaterality,
} from "@/lib/anatomy/organs";

vi.mock("@/components/visualization/anatomy-canvas", () => ({
  AnatomyCanvas: ({
    visibleOrganIds,
    selectedOrganId,
    onSelectOrgan,
  }: {
    visibleOrganIds: Set<string>;
    selectedOrganId: string | null;
    onSelectOrgan: (id: string) => void;
  }) => (
    <div
      data-testid="mock-anatomy-canvas"
      data-visible-count={visibleOrganIds.size}
      data-selected-organ={selectedOrganId ?? "none"}
    >
      <button type="button" onClick={() => onSelectOrgan("heart")}>
        Select Mock Heart
      </button>
    </div>
  ),
}));

describe("Phase 5 interactive 3D anatomy explorer", () => {
  afterEach(() => {
    cleanup();
  });

  it("maps verified GLB asset files on disk and separates left/right laterality meshes", () => {
    expect(ANATOMY_ORGANS.length).toBeGreaterThanOrEqual(16);

    const uniqueFiles = new Set(ANATOMY_ORGANS.map((organ) => organ.modelFile));
    for (const fileName of uniqueFiles) {
      const fullPath = path.join(
        process.cwd(),
        "public",
        "models",
        "anatomy",
        fileName,
      );
      expect(fs.existsSync(fullPath)).toBe(true);
      const header = fs.readFileSync(fullPath).subarray(0, 4).toString("ascii");
      expect(header).toBe("glTF");
    }

    expect(
      matchesOrganLaterality("VH_M_left_apical_bronchopulmonary_segment", "left"),
    ).toBe(true);
    expect(
      matchesOrganLaterality("VH_M_right_lateral_bronchopulmonary_segment", "left"),
    ).toBe(false);
    expect(matchesOrganLaterality("VH_M_hilum_R", "right")).toBe(true);
  });

  it("supports organ search, system filtering, visibility toggles, and selection", async () => {
    render(<AnatomyExplorerView reducedMotion={false} />);

    expect(await screen.findByText("Interactive Human Anatomy Scene")).toBeDefined();
    expect(screen.getByRole("heading", { name: "Brain" })).toBeDefined();

    // Organ click selection updates the right info panel
    fireEvent.click(screen.getByRole("button", { name: "Heart" }));
    expect(screen.getByRole("heading", { name: "Heart" })).toBeDefined();
    expect(screen.getByText(/VH_M_left_cardiac_atrium/i)).toBeDefined();

    // Filter by system
    fireEvent.click(screen.getByRole("button", { name: "Renal" }));
    expect(screen.getByRole("button", { name: "Left Kidney" })).toBeDefined();
    expect(screen.queryByRole("button", { name: "Brain" })).toBeNull();

    // Reset filter and test search
    fireEvent.click(screen.getByRole("button", { name: "All" }));
    const searchInput = screen.getByLabelText("Search organs");
    fireEvent.change(searchInput, { target: { value: "Trachea" } });
    expect(screen.getByRole("button", { name: "Trachea & Main Bronchi" })).toBeDefined();

    // Hide all & show all controls
    fireEvent.click(screen.getByRole("button", { name: "Hide all" }));
    expect(
      screen.getByRole("heading", { name: "Full Human Reference" }),
    ).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Show all" }));
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.getByRole("heading", { name: "Brain" })).toBeDefined();
  });

  it("walks through normal-anatomy guided tour steps and opens VR setup modal", () => {
    render(
      <AnatomyExplorerView
        reducedMotion={true}
        configuredVrUrl="https://vr.example.org"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Start Guided Tour/i }));
    expect(screen.getByText(`Step 1 / ${GUIDED_ANATOMY_TOUR.length}`)).toBeDefined();
    expect(screen.getByText(GUIDED_ANATOMY_TOUR[0].title)).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Next tour step" }));
    expect(screen.getByText(`Step 2 / ${GUIDED_ANATOMY_TOUR.length}`)).toBeDefined();
    expect(screen.getByText(GUIDED_ANATOMY_TOUR[1].title)).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: /Exit/i }));
    expect(screen.getByRole("button", { name: /Start Guided Tour/i })).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: /View in VR/i }));
    expect(screen.getByRole("dialog")).toBeDefined();
    expect(screen.getByText(/https:\/\/vr\.example\.org/i)).toBeDefined();
  });
});
