"use client";

import { OrbitControls } from "@react-three/drei";
import { Canvas, type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { type GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import {
  ANATOMY_ORGANS,
  type AnatomicalOrgan,
  DEFAULT_OVERVIEW_CAMERA,
  getOrganById,
  matchesOrganLaterality,
} from "@/lib/anatomy/organs";
import { detectWebGlSupport } from "@/lib/anatomy/webgl";

const gltfLoader = new GLTFLoader();
const gltfCache = new Map<string, Promise<GLTF>>();

function loadCachedGltf(url: string): Promise<GLTF> {
  const existing = gltfCache.get(url);
  if (existing) {
    return existing;
  }
  const promise = gltfLoader.loadAsync(url).catch((error) => {
    gltfCache.delete(url);
    throw error;
  });
  gltfCache.set(url, promise);
  return promise;
}

export interface AnatomyCameraCommand {
  nonce: number;
  type: "focus" | "reset" | "zoom-in" | "zoom-out" | "rotate-step";
  organId?: string | null;
}

interface OrganMeshGroupProps {
  organ: AnatomicalOrgan;
  visible: boolean;
  isSelected: boolean;
  isHovered: boolean;
  opacityScale: number;
  onSelect: (organId: string) => void;
  onHoverChange: (organId: string | null) => void;
  onLoaded: (modelUrl: string) => void;
  onFailed: (modelUrl: string, errorMessage: string) => void;
}

function OrganMeshGroup({
  organ,
  visible,
  isSelected,
  isHovered,
  opacityScale,
  onSelect,
  onHoverChange,
  onLoaded,
  onFailed,
}: OrganMeshGroupProps) {
  const [group, setGroup] = useState<THREE.Group | null>(null);
  const onLoadedRef = useRef(onLoaded);
  const onFailedRef = useRef(onFailed);

  useEffect(() => {
    onLoadedRef.current = onLoaded;
    onFailedRef.current = onFailed;
  }, [onLoaded, onFailed]);

  useEffect(() => {
    let active = true;
    const createdMaterials: THREE.MeshStandardMaterial[] = [];

    loadCachedGltf(organ.modelUrl)
      .then((gltf) => {
        if (!active) return;

        const cloned = gltf.scene.clone(true);
        const filteredRoot = new THREE.Group();
        filteredRoot.name = `bioscope_${organ.id}`;

        const baseColor = new THREE.Color(organ.colorHex);
        const meshesToKeep: THREE.Mesh[] = [];

        cloned.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            if (matchesOrganLaterality(mesh.name || "", organ.lateralityFilter)) {
              meshesToKeep.push(mesh);
            }
          }
        });

        for (const sourceMesh of meshesToKeep) {
          const mat = new THREE.MeshStandardMaterial({
            color: baseColor,
            roughness: organ.isSurfaceShell ? 0.65 : 0.44,
            metalness: 0.06,
            transparent: organ.isSurfaceShell || organ.defaultOpacity < 1,
            opacity: organ.defaultOpacity,
            depthWrite: !organ.isSurfaceShell,
            side: organ.isSurfaceShell ? THREE.DoubleSide : THREE.FrontSide,
          });
          createdMaterials.push(mat);

          const cleanMesh = new THREE.Mesh(sourceMesh.geometry, mat);
          cleanMesh.name = sourceMesh.name;
          cleanMesh.position.copy(sourceMesh.position);
          cleanMesh.quaternion.copy(sourceMesh.quaternion);
          cleanMesh.scale.copy(sourceMesh.scale);
          cleanMesh.userData.organId = organ.id;
          if (organ.isSurfaceShell) {
            cleanMesh.raycast = () => undefined;
          }
          filteredRoot.add(cleanMesh);
        }

        setGroup(filteredRoot);
        onLoadedRef.current(organ.modelUrl);
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message =
          error instanceof Error ? error.message : "Failed to load GLB model.";
        onFailedRef.current(organ.modelUrl, message);
      });

    return () => {
      active = false;
      for (const mat of createdMaterials) {
        mat.dispose();
      }
    };
  }, [organ.modelUrl, organ.id, organ.lateralityFilter, organ.colorHex, organ.defaultOpacity, organ.isSurfaceShell]);

  useEffect(() => {
    if (!group) return;

    const cyanHighlight = new THREE.Color("#22D3EE");
    const hoverHighlight = new THREE.Color("#14B8A6");
    const targetOpacity = organ.isSurfaceShell
      ? organ.defaultOpacity
      : Math.max(0.15, Math.min(1, organ.defaultOpacity * opacityScale));
    const needsTransparency = organ.isSurfaceShell || targetOpacity < 0.99;

    group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        mat.opacity = isSelected ? Math.max(targetOpacity, 0.95) : targetOpacity;
        mat.transparent = needsTransparency && !isSelected;
        mat.depthWrite = !organ.isSurfaceShell || isSelected;

        if (isSelected) {
          mat.emissive.copy(cyanHighlight);
          mat.emissiveIntensity = 0.52;
        } else if (isHovered) {
          mat.emissive.copy(hoverHighlight);
          mat.emissiveIntensity = 0.28;
        } else {
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
        }
        mat.needsUpdate = true;
      }
    });
  }, [group, isSelected, isHovered, opacityScale, organ.defaultOpacity, organ.isSurfaceShell]);

  if (!group || !visible) {
    return null;
  }

  function handleClick(event: ThreeEvent<MouseEvent>) {
    if (organ.isSurfaceShell) return;
    event.stopPropagation();
    onSelect(organ.id);
  }

  function handlePointerOver(event: ThreeEvent<PointerEvent>) {
    if (organ.isSurfaceShell) return;
    event.stopPropagation();
    document.body.style.cursor = "pointer";
    onHoverChange(organ.id);
  }

  function handlePointerOut() {
    if (organ.isSurfaceShell) return;
    document.body.style.cursor = "auto";
    onHoverChange(null);
  }

  return (
    <primitive
      object={group}
      onClick={handleClick}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
    />
  );
}

interface CameraControllerProps {
  command: AnatomyCameraCommand | null;
  autoRotate: boolean;
  reducedMotion: boolean;
}

function CameraController({
  command,
  autoRotate,
  reducedMotion,
}: CameraControllerProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();

  const desiredTarget = useRef(
    new THREE.Vector3(...DEFAULT_OVERVIEW_CAMERA.target),
  );
  const desiredPosition = useRef(
    new THREE.Vector3(...DEFAULT_OVERVIEW_CAMERA.position),
  );
  const isAnimating = useRef(false);

  useEffect(() => {
    if (!command) return;
    const controls = controlsRef.current;

    if (command.type === "reset") {
      desiredTarget.current.set(...DEFAULT_OVERVIEW_CAMERA.target);
      desiredPosition.current.set(...DEFAULT_OVERVIEW_CAMERA.position);
      isAnimating.current = true;
    } else if (command.type === "focus") {
      const organ = getOrganById(command.organId);
      if (organ) {
        desiredTarget.current.set(...organ.focusTarget);
        desiredPosition.current.set(...organ.cameraOffset);
        isAnimating.current = true;
      }
    } else if (command.type === "zoom-in" || command.type === "zoom-out") {
      const currentTarget = controls
        ? controls.target.clone()
        : desiredTarget.current.clone();
      const offset = camera.position.clone().sub(currentTarget);
      const factor = command.type === "zoom-in" ? 0.78 : 1.28;
      const newLen = THREE.MathUtils.clamp(offset.length() * factor, 0.22, 3.2);
      offset.normalize().multiplyScalar(newLen);
      desiredTarget.current.copy(currentTarget);
      desiredPosition.current.copy(currentTarget).add(offset);
      isAnimating.current = true;
    } else if (command.type === "rotate-step") {
      const currentTarget = controls
        ? controls.target.clone()
        : desiredTarget.current.clone();
      const offset = camera.position.clone().sub(currentTarget);
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 4);
      desiredTarget.current.copy(currentTarget);
      desiredPosition.current.copy(currentTarget).add(offset);
      isAnimating.current = true;
    }

    if (reducedMotion && isAnimating.current && controls) {
      camera.position.copy(desiredPosition.current);
      controls.target.copy(desiredTarget.current);
      controls.update();
      isAnimating.current = false;
    }
  }, [command, camera, reducedMotion]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (isAnimating.current) {
      const alpha = Math.min(1, delta * 6.5);
      camera.position.lerp(desiredPosition.current, alpha);
      controls.target.lerp(desiredTarget.current, alpha);
      controls.update();

      if (
        camera.position.distanceTo(desiredPosition.current) < 0.004 &&
        controls.target.distanceTo(desiredTarget.current) < 0.004
      ) {
        camera.position.copy(desiredPosition.current);
        controls.target.copy(desiredTarget.current);
        controls.update();
        isAnimating.current = false;
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping={!reducedMotion}
      dampingFactor={0.08}
      enablePan
      enableZoom
      minDistance={0.2}
      maxDistance={3.4}
      autoRotate={autoRotate && !reducedMotion}
      autoRotateSpeed={1.1}
      target={DEFAULT_OVERVIEW_CAMERA.target}
      onStart={() => {
        isAnimating.current = false;
      }}
    />
  );
}

export interface AnatomyCanvasProps {
  visibleOrganIds: Set<string>;
  selectedOrganId: string | null;
  hoveredOrganId: string | null;
  opacityScale: number;
  autoRotate: boolean;
  reducedMotion: boolean;
  cameraCommand: AnatomyCameraCommand | null;
  onSelectOrgan: (organId: string) => void;
  onHoverOrgan: (organId: string | null) => void;
  onProgressChange: (percent: number, failedAssets: string[]) => void;
}

export function AnatomyCanvas({
  visibleOrganIds,
  selectedOrganId,
  hoveredOrganId,
  opacityScale,
  autoRotate,
  reducedMotion,
  cameraCommand,
  onSelectOrgan,
  onHoverOrgan,
  onProgressChange,
}: AnatomyCanvasProps) {
  const [webGlSupported] = useState<boolean>(() => detectWebGlSupport());
  const loadedUrls = useRef(new Set<string>());
  const failedUrls = useRef(new Map<string, string>());

  const uniqueModelCount = useMemo(
    () => new Set(ANATOMY_ORGANS.map((organ) => organ.modelUrl)).size,
    [],
  );

  function notifyProgress() {
    const doneCount = loadedUrls.current.size + failedUrls.current.size;
    const pct = Math.min(100, Math.round((doneCount / uniqueModelCount) * 100));
    onProgressChange(pct, Array.from(failedUrls.current.keys()));
  }

  function handleOrganLoaded(url: string) {
    if (!loadedUrls.current.has(url)) {
      loadedUrls.current.add(url);
      notifyProgress();
    }
  }

  function handleOrganFailed(url: string, errorMessage: string) {
    if (!failedUrls.current.has(url)) {
      failedUrls.current.set(url, errorMessage);
      notifyProgress();
    }
  }

  useEffect(() => {
    return () => {
      document.body.style.cursor = "auto";
    };
  }, []);

  if (!webGlSupported) {
    return (
      <div
        role="status"
        className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-xl border border-amber-400/25 bg-[#081224]/90 p-6 text-center"
      >
        <p className="text-sm font-semibold text-slate-100">
          WebGL Graphics Context Unavailable
        </p>
        <p className="mt-2 max-w-md text-xs text-slate-300">
          This browser or hardware context does not expose WebGL2/WebGL. You can
          still browse all anatomical systems, guided tour steps, and verified
          source notes using the left and right workspace panels.
        </p>
      </div>
    );
  }

  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{
        position: DEFAULT_OVERVIEW_CAMERA.position,
        fov: 42,
        near: 0.01,
        far: 40,
      }}
      gl={{
        antialias: true,
        powerPreference: "high-performance",
      }}
      onPointerMissed={() => onSelectOrgan("")}
      style={{ background: "#060D1B" }}
    >
      <color attach="background" args={["#060D1B"]} />
      <ambientLight intensity={0.65} />
      <hemisphereLight args={["#bae6fd", "#0f172a", 0.7]} />
      <directionalLight position={[1.8, 2.5, 2.2]} intensity={1.35} color="#ffffff" />
      <directionalLight position={[-1.8, 1.2, -1.6]} intensity={0.7} color="#67e8f9" />
      <directionalLight position={[0, -1.5, 1.5]} intensity={0.35} color="#14b8a6" />

      <group name="bioscope_human_anatomy_assembly">
        {ANATOMY_ORGANS.map((organ) => (
          <OrganMeshGroup
            key={organ.id}
            organ={organ}
            visible={visibleOrganIds.has(organ.id)}
            isSelected={selectedOrganId === organ.id}
            isHovered={hoveredOrganId === organ.id}
            opacityScale={opacityScale}
            onSelect={onSelectOrgan}
            onHoverChange={onHoverOrgan}
            onLoaded={handleOrganLoaded}
            onFailed={handleOrganFailed}
          />
        ))}
      </group>

      <CameraController
        command={cameraCommand}
        autoRotate={autoRotate}
        reducedMotion={reducedMotion}
      />
    </Canvas>
  );
}
