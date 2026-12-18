"use client";

import { AlertTriangle, Glasses, RotateCcw, Smartphone } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ANATOMY_ORGANS } from "@/lib/anatomy/organs";
import { detectWebGlSupport } from "@/lib/anatomy/webgl";

/**
 * Public unauthenticated stereoscopic anatomy viewer route (/vr) for local and fallback mobile testing.
 */
export function PublicVrView() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stereoActive, setStereoActive] = useState(false);
  const [eyeSepMm, setEyeSepMm] = useState(64);
  const [progress, setProgress] = useState(0);
  const [sensorStatus, setSensorStatus] = useState(
    "Touch-drag orbit active · Tap Enable Motion Tracking to request gyroscope access",
  );
  const [webGlSupported] = useState<boolean>(() => detectWebGlSupport());
  const stereoFlagRef = useRef(false);
  const eyeSepRef = useRef(0.064);
  const recenterRef = useRef<(() => void) | null>(null);
  const gyroEnableRef = useRef<((enable: boolean) => void) | null>(null);

  useEffect(() => {
    stereoFlagRef.current = stereoActive;
  }, [stereoActive]);

  useEffect(() => {
    eyeSepRef.current = eyeSepMm / 1000;
  }, [eyeSepMm]);

  useEffect(() => {
    const container = stageRef.current;
    if (!container || !webGlSupported) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#060D1B");

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.02, 30);
    const stereoCamera = new THREE.StereoCamera();
    stereoCamera.eyeSep = eyeSepRef.current;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    scene.add(new THREE.HemisphereLight(0xbae6fd, 0x0f172a, 0.75));
    const dir = new THREE.DirectionalLight(0xffffff, 1.3);
    dir.position.set(1.8, 2.5, 2.2);
    scene.add(dir);

    const loader = new GLTFLoader();
    const materials: THREE.Material[] = [];
    const geometries: THREE.BufferGeometry[] = [];
    const uniqueFiles = Array.from(
      new Map(ANATOMY_ORGANS.map((o) => [o.modelUrl, o])).values(),
    );
    let done = 0;

    for (const organ of uniqueFiles) {
      loader.load(
        organ.modelUrl,
        (gltf) => {
          const color = new THREE.Color(organ.colorHex);
          gltf.scene.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const mesh = obj as THREE.Mesh;
              const mat = new THREE.MeshStandardMaterial({
                color,
                roughness: organ.isSurfaceShell ? 0.65 : 0.45,
                transparent: organ.defaultOpacity < 0.99,
                opacity: organ.defaultOpacity,
                depthWrite: !organ.isSurfaceShell,
                side: organ.isSurfaceShell ? THREE.DoubleSide : THREE.FrontSide,
              });
              materials.push(mat);
              geometries.push(mesh.geometry);
              const cloneMesh = new THREE.Mesh(mesh.geometry, mat);
              cloneMesh.position.copy(mesh.position);
              cloneMesh.quaternion.copy(mesh.quaternion);
              cloneMesh.scale.copy(mesh.scale);
              scene.add(cloneMesh);
            }
          });
          done += 1;
          setProgress(Math.round((done / uniqueFiles.length) * 100));
        },
        undefined,
        () => {
          done += 1;
          setProgress(Math.round((done / uniqueFiles.length) * 100));
        },
      );
    }

    let targetYaw = 0;
    let targetPitch = 0;
    let currentYaw = 0;
    let currentPitch = 0;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let gyroActive = false;
    let baselineAlpha: number | null = null;
    let baselineBeta: number | null = null;

    recenterRef.current = () => {
      targetYaw = 0;
      targetPitch = 0;
      baselineAlpha = null;
      baselineBeta = null;
    };

    gyroEnableRef.current = (enable: boolean) => {
      gyroActive = enable;
      baselineAlpha = null;
      baselineBeta = null;
    };

    function onPointerDown(e: PointerEvent) {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    }

    function onPointerMove(e: PointerEvent) {
      if (!dragging) return;
      targetYaw -= (e.clientX - lastX) * 0.008;
      targetPitch = Math.max(
        -0.9,
        Math.min(0.9, targetPitch + (e.clientY - lastY) * 0.006),
      );
      lastX = e.clientX;
      lastY = e.clientY;
    }

    function onPointerUp() {
      dragging = false;
    }

    function onOrientation(e: DeviceOrientationEvent) {
      if (!gyroActive || e.alpha === null || e.beta === null) return;
      if (baselineAlpha === null || baselineBeta === null) {
        baselineAlpha = e.alpha;
        baselineBeta = e.beta;
      }
      targetYaw = ((e.alpha - baselineAlpha) * Math.PI) / 180;
      targetPitch = Math.max(
        -0.85,
        Math.min(0.85, ((e.beta - baselineBeta) * Math.PI) / 180),
      );
    }

    function onResize() {
      if (!container) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 240);
      renderer.setSize(w, h);
    }

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("deviceorientation", onOrientation);
    window.addEventListener("resize", onResize);

    const focus = new THREE.Vector3(0, 0.36, 0);
    let active = true;

    renderer.setAnimationLoop(() => {
      if (!active) return;
      currentYaw += (targetYaw - currentYaw) * 0.12;
      currentPitch += (targetPitch - currentPitch) * 0.12;

      camera.position.set(
        focus.x + 1.55 * Math.sin(currentYaw) * Math.cos(currentPitch),
        focus.y + 1.55 * Math.sin(currentPitch),
        focus.z + 1.55 * Math.cos(currentYaw) * Math.cos(currentPitch),
      );
      camera.lookAt(focus);
      camera.updateMatrixWorld();

      const size = new THREE.Vector2();
      renderer.getSize(size);
      stereoCamera.eyeSep = eyeSepRef.current;

      if (stereoFlagRef.current) {
        const halfW = Math.floor(size.x / 2);
        const h = Math.floor(size.y);
        camera.aspect = Math.max(0.5, halfW / Math.max(h, 1));
        camera.updateProjectionMatrix();
        stereoCamera.update(camera);

        renderer.setScissorTest(true);
        renderer.setViewport(0, 0, halfW, h);
        renderer.setScissor(0, 0, halfW, h);
        renderer.render(scene, stereoCamera.cameraL);
        renderer.setViewport(halfW, 0, size.x - halfW, h);
        renderer.setScissor(halfW, 0, size.x - halfW, h);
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

    return () => {
      active = false;
      renderer.setAnimationLoop(null);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("deviceorientation", onOrientation);
      window.removeEventListener("resize", onResize);
      for (const m of materials) m.dispose();
      for (const g of geometries) g.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [webGlSupported]);

  async function handleEnableMotion() {
    if (typeof window === "undefined" || !("DeviceOrientationEvent" in window)) {
      setSensorStatus("Motion sensors unavailable here. Touch-drag orbit active.");
      return;
    }
    const dev = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<"granted" | "denied">;
    };
    if (typeof dev.requestPermission === "function") {
      try {
        const res = await dev.requestPermission();
        if (res === "granted") {
          gyroEnableRef.current?.(true);
          setSensorStatus("Gyroscope motion tracking enabled.");
        } else {
          gyroEnableRef.current?.(false);
          setSensorStatus("Motion permission denied. Touch-drag fallback active.");
        }
      } catch {
        setSensorStatus("Motion permission request declined. Touch-drag active.");
      }
    } else {
      gyroEnableRef.current?.(true);
      setSensorStatus("Device orientation tracking enabled.");
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-[#060D1B] text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cyan-400/20 bg-[#0B1728] px-4 py-3 text-xs">
        <div className="flex items-center gap-2">
          <Glasses className="size-4 text-cyan-300" aria-hidden="true" />
          <span className="font-semibold">BioScope Mobile VR Mode</span>
          <Badge variant="teal">Public Educational Models Only</Badge>
          {progress < 100 ? <Badge variant="cyan">{progress}%</Badge> : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={stereoActive ? "secondary" : "default"}
            size="sm"
            onClick={() => setStereoActive((v) => !v)}
          >
            {stereoActive ? "Exit Stereo VR" : "Start Stereo VR"}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleEnableMotion}
          >
            <Smartphone className="size-3.5" aria-hidden="true" />
            Enable Motion Tracking
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => recenterRef.current?.()}
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            Recenter
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-400/10 bg-[#081224] px-4 py-2 text-[11px] text-slate-300">
        <span>{sensorStatus}</span>
        <label className="flex items-center gap-2">
          <span>Eye separation: {eyeSepMm} mm</span>
          <input
            type="range"
            min={48}
            max={76}
            value={eyeSepMm}
            onChange={(e) => setEyeSepMm(Number(e.target.value))}
            aria-label="Stereo eye separation millimetres"
            className="w-24 accent-cyan-400"
          />
        </label>
      </div>

      <div className="relative flex-1">
        {!webGlSupported ? (
          <div className="flex h-[70vh] flex-col items-center justify-center gap-2 p-6 text-center text-xs">
            <AlertTriangle className="size-6 text-amber-300" aria-hidden="true" />
            <p>WebGL is unavailable in this browser context.</p>
          </div>
        ) : null}
        <div ref={stageRef} className="h-[calc(100vh-110px)] w-full" />
        {stereoActive ? (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-cyan-400/60"
          />
        ) : null}
      </div>
    </div>
  );
}
