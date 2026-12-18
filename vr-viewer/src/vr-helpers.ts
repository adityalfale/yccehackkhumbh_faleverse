export interface VrDeviceCapabilities {
  hasDeviceOrientation: boolean;
  requiresMotionPermission: boolean;
  hasScreenOrientation: boolean;
  hasFullscreen: boolean;
  hasWebGl: boolean;
  hasWebXrApi: boolean;
}

export interface OrientationSample {
  alpha: number | null;
  beta: number | null;
  gamma: number | null;
}

export interface OrientationBaseline {
  alpha: number;
  beta: number;
}

/**
 * Computes genuine horizontal camera stereo eye offsets in meters (eyeSep in [0.04, 0.085]).
 */
export function clampEyeSeparation(eyeSeparationMeters: number): number {
  if (!Number.isFinite(eyeSeparationMeters)) return 0.064;
  return Math.max(0.04, Math.min(0.085, eyeSeparationMeters));
}

export function isLandscapeViewport(width: number, height: number): boolean {
  return width >= height;
}

/**
 * Inspects browser feature availability without mutating state or triggering permission dialogs.
 */
export function detectVrCapabilities(): VrDeviceCapabilities {
  if (typeof window === "undefined") {
    return {
      hasDeviceOrientation: false,
      requiresMotionPermission: false,
      hasScreenOrientation: false,
      hasFullscreen: false,
      hasWebGl: false,
      hasWebXrApi: false,
    };
  }

  const win = window as unknown as {
    DeviceOrientationEvent?: { requestPermission?: () => Promise<string> };
  };

  let hasWebGl = false;
  try {
    const canvas = document.createElement("canvas");
    hasWebGl = Boolean(
      canvas.getContext("webgl2") ?? canvas.getContext("webgl"),
    );
  } catch {
    hasWebGl = false;
  }

  return {
    hasDeviceOrientation: "DeviceOrientationEvent" in window,
    requiresMotionPermission:
      typeof win.DeviceOrientationEvent?.requestPermission === "function",
    hasScreenOrientation:
      typeof screen !== "undefined" && "orientation" in screen,
    hasFullscreen:
      typeof document !== "undefined" &&
      Boolean(document.documentElement?.requestFullscreen),
    hasWebGl,
    hasWebXrApi:
      typeof navigator !== "undefined" && "xr" in navigator && Boolean(navigator.xr),
  };
}

/**
 * Must only be invoked inside an explicit user click/tap handler on iOS 13+ Safari.
 */
export async function requestMotionTrackingPermission(): Promise<
  "granted" | "denied" | "unsupported"
> {
  if (typeof window === "undefined" || !("DeviceOrientationEvent" in window)) {
    return "unsupported";
  }

  const deviceOrientation = window.DeviceOrientationEvent as unknown as {
    requestPermission?: () => Promise<"granted" | "denied">;
  };

  if (typeof deviceOrientation.requestPermission !== "function") {
    return "granted";
  }

  try {
    const result = await deviceOrientation.requestPermission();
    return result === "granted" ? "granted" : "denied";
  } catch {
    return "denied";
  }
}

export function normalizeAngleDeltaDegrees(current: number, baseline: number): number {
  let diff = current - baseline;
  while (diff > 180) diff -= 360;
  while (diff < -180) diff += 360;
  return diff;
}

/**
 * Converts a raw DeviceOrientation sample relative to a calibrated baseline into clamped yaw/pitch radians.
 */
export function computeHeadAnglesFromOrientation(
  sample: OrientationSample,
  baseline: OrientationBaseline | null,
): { yawRad: number; pitchRad: number; updatedBaseline: OrientationBaseline } {
  const alpha = sample.alpha ?? 0;
  const beta = sample.beta ?? 90;
  const activeBaseline = baseline ?? { alpha, beta };

  const yawDeg = normalizeAngleDeltaDegrees(alpha, activeBaseline.alpha);
  const pitchDeg = Math.max(
    -55,
    Math.min(55, normalizeAngleDeltaDegrees(beta, activeBaseline.beta)),
  );

  return {
    yawRad: (yawDeg * Math.PI) / 180,
    pitchRad: (pitchDeg * Math.PI) / 180,
    updatedBaseline: activeBaseline,
  };
}
