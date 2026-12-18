import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { VR_ANATOMY_ORGANS, type VrOrganSpec } from "./organs";
import {
  clampEyeSeparation,
  computeHeadAnglesFromOrientation,
  type OrientationBaseline,
  type OrientationSample,
} from "./vr-helpers";

export interface StereoAnatomyController {
  enterStereoMode: () => void;
  exitStereoMode: () => void;
  recenter: () => void;
  setEyeSeparation: (meters: number) => void;
  setTourOrgan: (organ: VrOrganSpec | null) => void;
  setGyroEnabled: (enabled: boolean) => void;
  tryEnterWebXr: () => Promise<boolean>;
  dispose: () => void;
}

export function createStereoAnatomyViewer(params: {
  container: HTMLElement;
  modelBaseUrl: string;
  onProgress: (percent: number, failedCount: number) => void;
  onError: (msg: string) => void;
}): StereoAnatomyController {
  const { container, modelBaseUrl, onProgress, onError } = params;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#060D1B");

  const width = Math.max(container.clientWidth, 320);
  const height = Math.max(container.clientHeight, 240);

  const camera = new THREE.PerspectiveCamera(48, width / height, 0.02, 30);
  camera.position.set(0, 0.42, 1.55);

  const stereoCamera = new THREE.StereoCamera();
  stereoCamera.eyeSep = 0.064;
  stereoCamera.aspect = 0.5;

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.xr.enabled = true;
  container.appendChild(renderer.domElement);

  // Subtle lighting aligned to dark navy BioScope palette
  scene.add(new THREE.AmbientLight(0xffffff, 0.7));
  scene.add(new THREE.HemisphereLight(0xbae6fd, 0x0f172a, 0.75));
  const key = new THREE.DirectionalLight(0xffffff, 1.3);
  key.position.set(1.8, 2.4, 2.2);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x22d3ee, 0.65);
  rim.position.set(-1.6, 1.0, -1.6);
  scene.add(rim);

  const assemblyGroup = new THREE.Group();
  scene.add(assemblyGroup);

  const organGroups = new Map<string, THREE.Group>();
  const disposableMaterials: THREE.Material[] = [];
  const disposableGeometries: THREE.BufferGeometry[] = [];

  const loader = new GLTFLoader();
  let completed = 0;
  let failed = 0;

  for (const spec of VR_ANATOMY_ORGANS) {
    const url = `${modelBaseUrl.replace(/\/+$/, "")}/${spec.file}`;
    loader.load(
      url,
      (gltf) => {
        const group = new THREE.Group();
        const color = new THREE.Color(spec.colorHex);
        gltf.scene.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            const mat = new THREE.MeshStandardMaterial({
              color,
              roughness: spec.isSurface ? 0.65 : 0.45,
              metalness: 0.05,
              transparent: spec.opacity < 0.99,
              opacity: spec.opacity,
              depthWrite: !spec.isSurface,
              side: spec.isSurface ? THREE.DoubleSide : THREE.FrontSide,
            });
            disposableMaterials.push(mat);
            disposableGeometries.push(mesh.geometry);
            const clean = new THREE.Mesh(mesh.geometry, mat);
            clean.position.copy(mesh.position);
            clean.quaternion.copy(mesh.quaternion);
            clean.scale.copy(mesh.scale);
            group.add(clean);
          }
        });
        organGroups.set(spec.id, group);
        assemblyGroup.add(group);
        completed += 1;
        onProgress(
          Math.round(((completed + failed) / VR_ANATOMY_ORGANS.length) * 100),
          failed,
        );
      },
      undefined,
      () => {
        failed += 1;
        completed += 1;
        onProgress(
          Math.round((completed / VR_ANATOMY_ORGANS.length) * 100),
          failed,
        );
      },
    );
  }

  let stereoActive = false;
  let gyroEnabled = false;
  let gyroBaseline: OrientationBaseline | null = null;
  let lastSample: OrientationSample | null = null;

  let targetYaw = 0;
  let targetPitch = 0;
  let currentYaw = 0;
  let currentPitch = 0;
  let zoomDistance = 1.55;
  const targetFocus = new THREE.Vector3(0, 0.38, 0);
  const currentFocus = new THREE.Vector3(0, 0.38, 0);

  // Touch drag fallback
  let activeTouchX: number | null = null;
  let activeTouchY: number | null = null;
  let activePinchDist: number | null = null;

  function onPointerDown(e: PointerEvent) {
    activeTouchX = e.clientX;
    activeTouchY = e.clientY;
  }

  function onPointerMove(e: PointerEvent) {
    if (activeTouchX === null || activeTouchY === null) return;
    const dx = e.clientX - activeTouchX;
    const dy = e.clientY - activeTouchY;
    activeTouchX = e.clientX;
    activeTouchY = e.clientY;
    targetYaw -= dx * 0.008;
    targetPitch = Math.max(-0.95, Math.min(0.95, targetPitch + dy * 0.006));
  }

  function onPointerUp() {
    activeTouchX = null;
    activeTouchY = null;
  }

  function onTouchMove(e: TouchEvent) {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      if (activePinchDist !== null) {
        const delta = activePinchDist - dist;
        zoomDistance = THREE.MathUtils.clamp(zoomDistance + delta * 0.004, 0.45, 2.4);
      }
      activePinchDist = dist;
    }
  }

  function onTouchEnd() {
    activePinchDist = null;
  }

  function onWheel(e: WheelEvent) {
    e.preventDefault();
    zoomDistance = THREE.MathUtils.clamp(zoomDistance + e.deltaY * 0.001, 0.45, 2.4);
  }

  function onDeviceOrientation(e: DeviceOrientationEvent) {
    if (!gyroEnabled) return;
    const sample: OrientationSample = {
      alpha: e.alpha,
      beta: e.beta,
      gamma: e.gamma,
    };
    lastSample = sample;
    const { yawRad, pitchRad, updatedBaseline } =
      computeHeadAnglesFromOrientation(sample, gyroBaseline);
    gyroBaseline = updatedBaseline;
    targetYaw = yawRad;
    targetPitch = pitchRad;
  }

  function onResize() {
    const w = Math.max(container.clientWidth, 320);
    const h = Math.max(container.clientHeight, 240);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  renderer.domElement.addEventListener("touchmove", onTouchMove, { passive: true });
  renderer.domElement.addEventListener("touchend", onTouchEnd);
  renderer.domElement.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("deviceorientation", onDeviceOrientation);
  window.addEventListener("resize", onResize);

  let disposed = false;

  renderer.setAnimationLoop(() => {
    if (disposed) return;

    currentYaw += (targetYaw - currentYaw) * 0.12;
    currentPitch += (targetPitch - currentPitch) * 0.12;
    currentFocus.lerp(targetFocus, 0.08);

    const x =
      currentFocus.x + zoomDistance * Math.sin(currentYaw) * Math.cos(currentPitch);
    const y = currentFocus.y + zoomDistance * Math.sin(currentPitch);
    const z =
      currentFocus.z + zoomDistance * Math.cos(currentYaw) * Math.cos(currentPitch);

    camera.position.set(x, y, z);
    camera.lookAt(currentFocus);
    camera.updateMatrixWorld();

    const size = new THREE.Vector2();
    renderer.getSize(size);

    if (stereoActive && !renderer.xr.isPresenting) {
      const halfW = Math.floor(size.x / 2);
      const fullH = Math.floor(size.y);

      camera.aspect = Math.max(0.5, halfW / Math.max(fullH, 1));
      camera.updateProjectionMatrix();
      stereoCamera.update(camera);

      renderer.setScissorTest(true);
      // Left eye perspective
      renderer.setViewport(0, 0, halfW, fullH);
      renderer.setScissor(0, 0, halfW, fullH);
      renderer.render(scene, stereoCamera.cameraL);

      // Right eye perspective
      renderer.setViewport(halfW, 0, size.x - halfW, fullH);
      renderer.setScissor(halfW, 0, size.x - halfW, fullH);
      renderer.render(scene, stereoCamera.cameraR);
      renderer.setScissorTest(false);
    } else {
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, size.x, size.y);
      camera.aspect = size.x / Math.max(size.y, 1);
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    }
  });

  return {
    enterStereoMode() {
      stereoActive = true;
      onResize();
    },
    exitStereoMode() {
      stereoActive = false;
      const activeSession = renderer.xr.getSession();
      if (activeSession) {
        activeSession.end().catch(() => undefined);
      }
      onResize();
    },
    recenter() {
      targetYaw = 0;
      targetPitch = 0;
      if (lastSample && lastSample.alpha !== null && lastSample.beta !== null) {
        gyroBaseline = { alpha: lastSample.alpha, beta: lastSample.beta };
      } else {
        gyroBaseline = null;
      }
    },
    setEyeSeparation(meters: number) {
      stereoCamera.eyeSep = clampEyeSeparation(meters);
    },
    setTourOrgan(organ: VrOrganSpec | null) {
      if (!organ) {
        targetFocus.set(0, 0.38, 0);
        zoomDistance = 1.55;
      } else {
        targetFocus.set(...organ.focusTarget);
        zoomDistance = 0.72;
      }
      for (const [id, group] of organGroups.entries()) {
        const isTarget = organ?.id === id;
        group.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mat = (obj as THREE.Mesh).material as THREE.MeshStandardMaterial;
            if (isTarget) {
              mat.emissive.setHex(0x22d3ee);
              mat.emissiveIntensity = 0.48;
            } else {
              mat.emissive.setHex(0x000000);
              mat.emissiveIntensity = 0;
            }
          }
        });
      }
    },
    setGyroEnabled(enabled: boolean) {
      gyroEnabled = enabled;
      if (enabled) {
        gyroBaseline = null;
      }
    },
    async tryEnterWebXr(): Promise<boolean> {
      const xrNav = (navigator as unknown as {
        xr?: {
          isSessionSupported: (mode: string) => Promise<boolean>;
          requestSession: (mode: string, init?: object) => Promise<XRSession>;
        };
      }).xr;
      if (!xrNav) return false;
      try {
        const supported = await xrNav.isSessionSupported("immersive-vr");
        if (!supported) return false;
        const session = await xrNav.requestSession("immersive-vr", {
          optionalFeatures: ["local-floor", "bounded-floor"],
        });
        await renderer.xr.setSession(session);
        return true;
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "WebXR session declined.";
        onError(msg);
        return false;
      }
    },
    dispose() {
      disposed = true;
      renderer.setAnimationLoop(null);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("touchmove", onTouchMove);
      renderer.domElement.removeEventListener("touchend", onTouchEnd);
      renderer.domElement.removeEventListener("wheel", onWheel);
      window.removeEventListener("deviceorientation", onDeviceOrientation);
      window.removeEventListener("resize", onResize);
      for (const m of disposableMaterials) m.dispose();
      for (const g of disposableGeometries) g.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
