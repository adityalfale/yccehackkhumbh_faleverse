import { cleanup, render, screen } from "@testing-library/react";
import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VrLaunchModal } from "@/components/visualization/vr-launch-modal";
import { resolveConfiguredVrUrl } from "@/lib/env";
import { VR_ANATOMY_ORGANS } from "../../vr-viewer/src/organs";
import {
  clampEyeSeparation,
  computeHeadAnglesFromOrientation,
  isLandscapeViewport,
  requestMotionTrackingPermission,
} from "../../vr-viewer/src/vr-helpers";

describe("Phase 6 optional mobile VR viewer and QR pairing", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("rejects localhost or http VR URLs and normalizes valid https URLs", () => {
    expect(resolveConfiguredVrUrl("")).toBeNull();
    expect(resolveConfiguredVrUrl("http://localhost:3001/vr")).toBeNull();
    expect(resolveConfiguredVrUrl("http://127.0.0.1:4173")).toBeNull();
    expect(resolveConfiguredVrUrl("http://vr.example.org")).toBeNull();
    expect(resolveConfiguredVrUrl("https://vr.example.org///")).toBe(
      "https://vr.example.org",
    );
  });

  it("renders a scannable QR code when NEXT_PUBLIC_VR_URL is valid and honest notice when unset", () => {
    const { rerender } = render(
      <VrLaunchModal open={true} configuredVrUrl={null} onClose={vi.fn()} />,
    );
    expect(screen.getByText(/Standalone VR URL Not Configured/i)).toBeDefined();
    expect(
      screen.queryByTitle("QR code for standalone BioScope mobile VR viewer"),
    ).toBeNull();

    rerender(
      <VrLaunchModal
        open={true}
        configuredVrUrl="https://vr.bioscope.example"
        onClose={vi.fn()}
      />,
    );
    expect(
      screen.getByTitle("QR code for standalone BioScope mobile VR viewer"),
    ).toBeDefined();
    expect(screen.getByText("https://vr.bioscope.example")).toBeDefined();
  });

  it("handles stereo eye separation, landscape detection, orientation clamping, and permission denial", async () => {
    expect(clampEyeSeparation(0.01)).toBe(0.04);
    expect(clampEyeSeparation(0.064)).toBe(0.064);
    expect(clampEyeSeparation(0.2)).toBe(0.085);

    expect(isLandscapeViewport(844, 390)).toBe(true);
    expect(isLandscapeViewport(390, 844)).toBe(false);

    const first = computeHeadAnglesFromOrientation(
      { alpha: 180, beta: 90, gamma: 0 },
      null,
    );
    expect(first.yawRad).toBe(0);
    expect(first.pitchRad).toBe(0);

    const turned = computeHeadAnglesFromOrientation(
      { alpha: 225, beta: 100, gamma: 0 },
      first.updatedBaseline,
    );
    expect(turned.yawRad).toBeCloseTo(Math.PI / 4, 4);

    // Motion permission denied fallback
    vi.stubGlobal("DeviceOrientationEvent", {
      requestPermission: vi.fn().mockResolvedValue("denied"),
    });
    expect(await requestMotionTrackingPermission()).toBe("denied");
  });

  it("copies all required public GLB assets into vr-viewer without auth dependencies", () => {
    for (const organ of VR_ANATOMY_ORGANS) {
      const vrModelPath = path.join(
        process.cwd(),
        "vr-viewer",
        "public",
        "models",
        "anatomy",
        organ.file,
      );
      expect(fs.existsSync(vrModelPath)).toBe(true);
    }

    const vrPkg = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), "vr-viewer", "package.json"), "utf8"),
    ) as { dependencies: Record<string, string> };
    expect(vrPkg.dependencies["@supabase/supabase-js"]).toBeUndefined();
    expect(vrPkg.dependencies["@supabase/ssr"]).toBeUndefined();
  });
});
