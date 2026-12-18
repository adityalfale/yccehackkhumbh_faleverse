import "./style.css";
import { VR_TOUR_ORGANS } from "./organs";
import { createStereoAnatomyViewer } from "./stereo-viewer";
import {
  clampEyeSeparation,
  detectVrCapabilities,
  isLandscapeViewport,
  requestMotionTrackingPermission,
} from "./vr-helpers";

const root = document.getElementById("app");
if (!root) {
  throw new Error("Root container #app not found.");
}

const envMeta = import.meta as unknown as {
  env?: { VITE_MODEL_BASE_URL?: string };
};
const modelBaseUrl =
  (envMeta.env?.VITE_MODEL_BASE_URL || "").trim() || "/models/anatomy";

const capabilities = detectVrCapabilities();

root.innerHTML = `
  <div class="vr-shell">
    <div id="canvas-stage" class="vr-stage"></div>
    <div id="stereo-divider" class="stereo-divider hidden" aria-hidden="true"></div>

    <div id="pre-vr-panel" class="pre-vr-panel">
      <div class="card">
        <div class="header-row">
          <div>
            <p class="eyebrow">BIOSCOPE EDUCATIONAL ANATOMY</p>
            <h1>Irusu Mobile VR Companion</h1>
          </div>
          <span id="load-badge" class="badge">Loading 0%</span>
        </div>

        <p class="sub">
          Public NIH HuBMAP 3D reference organs. No login, cookies, or private research data are accessed in this viewer.
        </p>

        <div id="orientation-warning" class="notice warn hidden">
          Rotate your smartphone horizontally into landscape orientation before placing it inside the Irusu headset.
        </div>

        <div id="sensor-status" class="notice info">
          Motion sensors ready to request · Touch drag orbit always active
        </div>

        <div class="controls-grid">
          <button id="btn-start-vr" class="btn primary" type="button">Start VR</button>
          <button id="btn-tour" class="btn teal" type="button">Start Guided Tour</button>
          <button id="btn-motion" class="btn outline" type="button">Enable Motion Tracking</button>
          <button id="btn-recenter" class="btn outline" type="button">Recenter</button>
        </div>

        <label class="slider-row">
          <span>Eye Separation (IPD)</span>
          <input id="eye-sep" type="range" min="48" max="76" value="64" step="1" />
          <span id="eye-sep-val" class="mono">64 mm</span>
        </label>

        <p class="comfort-note">
          Comfort notice: Keep head movements smooth. Stop immediately and remove the headset if you experience dizziness, nausea, or eye strain.
        </p>
      </div>
    </div>

    <div id="in-vr-hud" class="in-vr-hud hidden">
      <div class="hud-top">
        <span id="hud-organ-pill" class="hud-pill">Normal Anatomy Overview</span>
        <div class="hud-actions">
          <button id="btn-hud-tour-next" class="hud-btn" type="button">Next Organ</button>
          <button id="btn-hud-recenter" class="hud-btn" type="button">Recenter</button>
          <button id="btn-exit-vr" class="hud-btn danger" type="button">Exit VR</button>
        </div>
      </div>
    </div>
  </div>
`;

const stage = document.getElementById("canvas-stage") as HTMLElement;
const divider = document.getElementById("stereo-divider") as HTMLElement;
const preVrPanel = document.getElementById("pre-vr-panel") as HTMLElement;
const inVrHud = document.getElementById("in-vr-hud") as HTMLElement;
const loadBadge = document.getElementById("load-badge") as HTMLElement;
const orientWarn = document.getElementById("orientation-warning") as HTMLElement;
const sensorStatus = document.getElementById("sensor-status") as HTMLElement;
const hudOrganPill = document.getElementById("hud-organ-pill") as HTMLElement;
const eyeSepInput = document.getElementById("eye-sep") as HTMLInputElement;
const eyeSepVal = document.getElementById("eye-sep-val") as HTMLElement;

function updateOrientationNotice() {
  const landscape = isLandscapeViewport(window.innerWidth, window.innerHeight);
  orientWarn.classList.toggle("hidden", landscape);
}
updateOrientationNotice();
window.addEventListener("resize", updateOrientationNotice);

if (!capabilities.hasWebGl) {
  sensorStatus.textContent =
    "WebGL context is unavailable on this browser. Cannot initialise stereo 3D rendering.";
  sensorStatus.className = "notice warn";
}

const viewer = createStereoAnatomyViewer({
  container: stage,
  modelBaseUrl,
  onProgress(percent, failedCount) {
    loadBadge.textContent =
      percent >= 100
        ? failedCount > 0
          ? `Ready (${failedCount} skipped)`
          : "Assets Ready"
        : `Loading ${percent}%`;
  },
  onError(msg) {
    sensorStatus.textContent = msg;
  },
});

let tourIdx = -1;

function advanceTour() {
  tourIdx = (tourIdx + 1) % VR_TOUR_ORGANS.length;
  const spec = VR_TOUR_ORGANS[tourIdx];
  viewer.setTourOrgan(spec);
  hudOrganPill.textContent = `${spec.name}: ${spec.summary}`;
}

async function enterVrExperience() {
  // Attempt fullscreen + landscape orientation lock where supported
  try {
    if (document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen();
    }
    const orient = screen.orientation as unknown as {
      lock?: (mode: string) => Promise<void>;
    };
    if (orient?.lock) {
      await orient.lock("landscape");
    }
  } catch {
    // Orientation lock is optional and restricted on some mobile browsers
  }

  const xrEntered = capabilities.hasWebXrApi ? await viewer.tryEnterWebXr() : false;
  if (!xrEntered) {
    viewer.enterStereoMode();
    divider.classList.remove("hidden");
  }
  preVrPanel.classList.add("hidden");
  inVrHud.classList.remove("hidden");
}

function exitVrExperience() {
  viewer.exitStereoMode();
  viewer.setTourOrgan(null);
  tourIdx = -1;
  hudOrganPill.textContent = "Normal Anatomy Overview";
  divider.classList.add("hidden");
  inVrHud.classList.add("hidden");
  preVrPanel.classList.remove("hidden");
  if (document.fullscreenElement) {
    document.exitFullscreen().catch(() => undefined);
  }
}

document.getElementById("btn-start-vr")?.addEventListener("click", () => {
  void enterVrExperience();
});

document.getElementById("btn-tour")?.addEventListener("click", () => {
  advanceTour();
  void enterVrExperience();
});

document.getElementById("btn-motion")?.addEventListener("click", async () => {
  const status = await requestMotionTrackingPermission();
  if (status === "granted") {
    viewer.setGyroEnabled(true);
    sensorStatus.textContent =
      "Motion tracking enabled. Move smartphone to look around; touch drag remains available.";
    sensorStatus.className = "notice ok";
  } else if (status === "denied") {
    viewer.setGyroEnabled(false);
    sensorStatus.textContent =
      "Motion sensor permission denied. Touch drag fallback remains active.";
    sensorStatus.className = "notice warn";
  } else {
    viewer.setGyroEnabled(false);
    sensorStatus.textContent =
      "Gyroscope sensors unsupported on this browser. Touch drag controls active.";
    sensorStatus.className = "notice info";
  }
});

document.getElementById("btn-recenter")?.addEventListener("click", () => {
  viewer.recenter();
});

document.getElementById("btn-hud-recenter")?.addEventListener("click", () => {
  viewer.recenter();
});

document.getElementById("btn-hud-tour-next")?.addEventListener("click", () => {
  advanceTour();
});

document.getElementById("btn-exit-vr")?.addEventListener("click", () => {
  exitVrExperience();
});

eyeSepInput.addEventListener("input", () => {
  const mm = Number(eyeSepInput.value);
  eyeSepVal.textContent = `${mm} mm`;
  viewer.setEyeSeparation(clampEyeSeparation(mm / 1000));
});
