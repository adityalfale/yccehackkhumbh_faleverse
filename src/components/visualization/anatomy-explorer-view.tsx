"use client";

import {
  Activity,
  Box,
  CheckSquare,
  ExternalLink,
  Eye,
  EyeOff,
  Glasses,
  Info,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Search,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Square,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { AnatomyCameraCommand } from "@/components/visualization/anatomy-canvas";
import { WebGlErrorBoundary } from "@/components/visualization/webgl-error-boundary";
import {
  ANATOMICAL_SYSTEMS,
  ANATOMY_ORGANS,
  type AnatomicalSystem,
  GUIDED_ANATOMY_TOUR,
  getOrganById,
} from "@/lib/anatomy/organs";
import { cn } from "@/lib/utils";

const AnatomyCanvas = dynamic(
  () =>
    import("@/components/visualization/anatomy-canvas").then(
      (mod) => mod.AnatomyCanvas,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[420px] items-center justify-center rounded-xl bg-[#060D1B] text-xs text-slate-400">
        Initialising WebGL 3D anatomy engine...
      </div>
    ),
  },
);

export interface AnatomyExplorerViewProps {
  reducedMotion?: boolean;
  configuredVrUrl?: string | null;
}

export function AnatomyExplorerView({
  reducedMotion = false,
  configuredVrUrl = null,
}: AnatomyExplorerViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSystem, setActiveSystem] = useState<AnatomicalSystem | "All">(
    "All",
  );
  const [visibleOrganIds, setVisibleOrganIds] = useState<Set<string>>(
    () => new Set(ANATOMY_ORGANS.map((organ) => organ.id)),
  );
  const [selectedOrganId, setSelectedOrganId] = useState<string | null>(
    "brain",
  );
  const [hoveredOrganId, setHoveredOrganId] = useState<string | null>(null);
  const [opacityScale, setOpacityScale] = useState<number>(1);
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [cameraCommand, setCameraCommand] =
    useState<AnatomyCameraCommand | null>(null);
  const [loadProgress, setLoadProgress] = useState<number>(0);
  const [failedAssets, setFailedAssets] = useState<string[]>([]);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [vrInfoOpen, setVrInfoOpen] = useState<boolean>(false);

  // Educational guided tour state
  const [tourActive, setTourActive] = useState<boolean>(false);
  const [tourPaused, setTourPaused] = useState<boolean>(false);
  const [tourIndex, setTourIndex] = useState<number>(0);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const nonceRef = useRef(0);

  const issueCameraCommand = useCallback(
    (
      type: AnatomyCameraCommand["type"],
      organId?: string | null,
    ) => {
      nonceRef.current += 1;
      setCameraCommand({
        nonce: nonceRef.current,
        type,
        organId,
      });
    },
    [],
  );

  const filteredOrgans = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ANATOMY_ORGANS.filter((organ) => {
      if (activeSystem !== "All" && organ.system !== activeSystem) {
        return false;
      }
      if (!q) return true;
      return (
        organ.name.toLowerCase().includes(q) ||
        organ.system.toLowerCase().includes(q) ||
        organ.biologicalFunction.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, activeSystem]);

  const selectedOrgan = useMemo(
    () => getOrganById(selectedOrganId),
    [selectedOrganId],
  );
  const currentTourStep = tourActive ? GUIDED_ANATOMY_TOUR[tourIndex] : null;

  const handleSelectOrgan = useCallback(
    (organId: string) => {
      if (!organId) {
        setSelectedOrganId(null);
        return;
      }
      setSelectedOrganId(organId);
      setVisibleOrganIds((prev) => {
        if (prev.has(organId)) return prev;
        const next = new Set(prev);
        next.add(organId);
        return next;
      });
      issueCameraCommand("focus", organId);
    },
    [issueCameraCommand],
  );

  function toggleOrganVisibility(organId: string) {
    setVisibleOrganIds((prev) => {
      const next = new Set(prev);
      if (next.has(organId)) {
        next.delete(organId);
        if (selectedOrganId === organId) {
          setSelectedOrganId(null);
        }
      } else {
        next.add(organId);
      }
      return next;
    });
  }

  function showAllOrgans() {
    setVisibleOrganIds(new Set(ANATOMY_ORGANS.map((organ) => organ.id)));
  }

  function hideAllOrgans() {
    setVisibleOrganIds(new Set());
    setSelectedOrganId(null);
  }

  function resetSelection() {
    showAllOrgans();
    setSelectedOrganId("brain");
    setActiveSystem("All");
    setSearchQuery("");
    setOpacityScale(1);
    setAutoRotate(false);
    setTourActive(false);
    setTourPaused(false);
    issueCameraCommand("reset");
  }

  const goToTourStep = useCallback(
    (index: number) => {
      const bounded = Math.max(
        0,
        Math.min(GUIDED_ANATOMY_TOUR.length - 1, index),
      );
      const step = GUIDED_ANATOMY_TOUR[bounded];
      setTourIndex(bounded);
      setTourActive(true);
      setTourPaused(false);
      handleSelectOrgan(step.organId);
    },
    [handleSelectOrgan],
  );

  function startTour() {
    showAllOrgans();
    goToTourStep(0);
  }

  function exitTour() {
    setTourActive(false);
    setTourPaused(false);
    issueCameraCommand("reset");
  }

  // Optional auto-advance during active unpaused guided tour (paused when reducedMotion is enabled).
  useEffect(() => {
    if (!tourActive || tourPaused || reducedMotion) {
      return;
    }
    const timer = window.setInterval(() => {
      setTourIndex((prev) => {
        const nextIdx = (prev + 1) % GUIDED_ANATOMY_TOUR.length;
        const step = GUIDED_ANATOMY_TOUR[nextIdx];
        handleSelectOrgan(step.organId);
        return nextIdx;
      });
    }, 9000);
    return () => window.clearInterval(timer);
  }, [tourActive, tourPaused, reducedMotion, handleSelectOrgan]);

  useEffect(() => {
    function syncFullscreenState() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener("fullscreenchange", syncFullscreenState);
    return () =>
      document.removeEventListener("fullscreenchange", syncFullscreenState);
  }, []);

  async function toggleFullscreen() {
    const el = stageRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Browser declined fullscreen cleanly without crashing viewer.
    }
  }

  const handleProgressChange = useCallback(
    (pct: number, failed: string[]) => {
      setLoadProgress(pct);
      setFailedAssets(failed);
    },
    [],
  );

  return (
    <div className="space-y-4">
      {/* Top Educational Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-400/20 bg-[#0B1728]/90 px-4 py-3 text-xs">
        <div className="flex items-center gap-2.5 text-slate-200">
          <Info className="size-4 shrink-0 text-cyan-300" aria-hidden="true" />
          <span>
            Educational human anatomy reference (NIH HuBMAP CCF 3D Reference
            Object Library, CC BY 4.0). Colour highlights indicate UI selection
            and organ differentiation, not disease progression or predictions.
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="teal">Normal Anatomy Reference</Badge>
          {loadProgress < 100 ? (
            <Badge variant="cyan">Loading assets {loadProgress}%</Badge>
          ) : (
            <Badge variant="slate">Assets Ready ({ANATOMY_ORGANS.length})</Badge>
          )}
        </div>
      </div>

      {/* Three-Panel Workspace */}
      <div className="grid gap-4 xl:grid-cols-[290px_minmax(0,1fr)_320px]">
        {/* LEFT PANEL — Organ Search, Systems, Layers, Guided Tour */}
        <Card className="border-cyan-400/20 bg-[#0B1728]/95">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2">
                <Box className="size-4 text-cyan-300" aria-hidden="true" />
                Anatomical Layers
              </span>
              <Badge variant="slate" className="text-[10px]">
                {visibleOrganIds.size}/{ANATOMY_ORGANS.length}
              </Badge>
            </CardTitle>
            <CardDescription className="text-xs">
              Filter systems, toggle organ visibility, or launch a guided tour.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Search */}
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <label htmlFor="organ-search-input" className="sr-only">
                Search organs
              </label>
              <input
                id="organ-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search organs or functions..."
                className="h-9 w-full rounded-lg border border-cyan-400/20 bg-[#060D1B] pr-3 pl-8 text-xs text-slate-100 placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            {/* Anatomical Systems */}
            <div className="space-y-1.5">
              <p className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                Anatomical System
              </p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveSystem("All")}
                  className={cn(
                    "rounded-md border px-2 py-1 text-[11px] transition-colors",
                    activeSystem === "All"
                      ? "border-cyan-400/50 bg-cyan-400/15 text-cyan-200"
                      : "border-slate-700 bg-[#060D1B] text-slate-300 hover:border-cyan-400/30",
                  )}
                >
                  All
                </button>
                {ANATOMICAL_SYSTEMS.map((system) => (
                  <button
                    key={system}
                    type="button"
                    onClick={() => setActiveSystem(system)}
                    className={cn(
                      "rounded-md border px-2 py-1 text-[11px] transition-colors",
                      activeSystem === system
                        ? "border-cyan-400/50 bg-cyan-400/15 text-cyan-200"
                        : "border-slate-700 bg-[#060D1B] text-slate-300 hover:border-cyan-400/30",
                    )}
                  >
                    {system}
                  </button>
                ))}
              </div>
            </div>

            {/* Bulk visibility buttons */}
            <div className="grid grid-cols-3 gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 px-2 text-[11px]"
                onClick={showAllOrgans}
              >
                <Eye className="size-3" aria-hidden="true" />
                Show all
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 px-2 text-[11px]"
                onClick={hideAllOrgans}
              >
                <EyeOff className="size-3" aria-hidden="true" />
                Hide all
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 px-2 text-[11px]"
                onClick={resetSelection}
              >
                <RotateCcw className="size-3" aria-hidden="true" />
                Reset
              </Button>
            </div>

            {/* Organ Checklist */}
            <div
              className="max-h-60 space-y-1 overflow-y-auto pr-1"
              aria-label="Organ visibility list"
            >
              {filteredOrgans.length === 0 ? (
                <p className="rounded-lg border border-slate-800 bg-[#060D1B] p-3 text-center text-xs text-slate-400">
                  No organs match your filter.
                </p>
              ) : (
                filteredOrgans.map((organ) => {
                  const isVisible = visibleOrganIds.has(organ.id);
                  const isSelected = selectedOrganId === organ.id;
                  return (
                    <div
                      key={organ.id}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition-colors",
                        isSelected
                          ? "border-cyan-400/50 bg-cyan-400/12 text-cyan-100"
                          : "border-slate-800/80 bg-[#060D1B]/75 text-slate-200 hover:border-cyan-400/25",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectOrgan(organ.id)}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                      >
                        <span
                          className="size-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: organ.colorHex }}
                          aria-hidden="true"
                        />
                        <span className="truncate font-medium">
                          {organ.name}
                        </span>
                      </button>
                      <label className="flex cursor-pointer items-center gap-1 text-[10px] text-slate-400">
                        <input
                          type="checkbox"
                          checked={isVisible}
                          onChange={() => toggleOrganVisibility(organ.id)}
                          aria-label={`Toggle visibility for ${organ.name}`}
                          className="size-3.5 accent-cyan-400"
                        />
                      </label>
                    </div>
                  );
                })
              )}
            </div>

            {/* Educational Guided Tour */}
            <div className="space-y-2.5 rounded-xl border border-teal-400/20 bg-[#081224] p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-teal-200">
                  <CheckSquare className="size-3.5" aria-hidden="true" />
                  Educational Guided Tour
                </p>
                {tourActive ? (
                  <Badge variant="cyan" className="text-[10px]">
                    Step {tourIndex + 1} / {GUIDED_ANATOMY_TOUR.length}
                  </Badge>
                ) : null}
              </div>

              {currentTourStep ? (
                <div className="space-y-2 text-xs">
                  <p className="font-medium text-slate-100">
                    {currentTourStep.title}
                  </p>
                  <p className="leading-relaxed text-slate-300">
                    {currentTourStep.summary}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 px-2 text-[11px]"
                      onClick={() =>
                        goToTourStep(
                          tourIndex === 0
                            ? GUIDED_ANATOMY_TOUR.length - 1
                            : tourIndex - 1,
                        )
                      }
                      aria-label="Previous tour step"
                    >
                      <SkipBack className="size-3" aria-hidden="true" />
                      Prev
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 px-2 text-[11px]"
                      onClick={() => setTourPaused((p) => !p)}
                    >
                      {tourPaused ? (
                        <>
                          <Play className="size-3" aria-hidden="true" />
                          Resume
                        </>
                      ) : (
                        <>
                          <Pause className="size-3" aria-hidden="true" />
                          Pause
                        </>
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 px-2 text-[11px]"
                      onClick={() =>
                        goToTourStep(
                          (tourIndex + 1) % GUIDED_ANATOMY_TOUR.length,
                        )
                      }
                      aria-label="Next tour step"
                    >
                      Next
                      <SkipForward className="size-3" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-[11px]"
                      onClick={startTour}
                    >
                      Restart
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-[11px] text-amber-200 hover:text-amber-100"
                      onClick={exitTour}
                    >
                      <Square className="size-3" aria-hidden="true" />
                      Exit
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-[11px] text-slate-300">
                    Step smoothly across normal cranial, respiratory, cardiac,
                    abdominal, and renal landmarks.
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    className="w-full"
                    onClick={startTour}
                  >
                    <Play className="size-3.5" aria-hidden="true" />
                    Start Guided Tour
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* CENTRE PANEL — Interactive 3D Viewport + Bottom Toolbar */}
        <div
          ref={stageRef}
          className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-cyan-400/20 bg-[#060D1B] shadow-xl"
        >
          {/* Viewport Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-400/15 bg-[#0B1728]/90 px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-cyan-400" aria-hidden="true" />
              <span className="font-medium text-slate-100">
                Interactive Human Anatomy Scene
              </span>
              {hoveredOrganId ? (
                <Badge variant="cyan" className="text-[10px]">
                  Hover: {getOrganById(hoveredOrganId)?.name}
                </Badge>
              ) : null}
            </div>
            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              <span>Drag to orbit · Scroll/pinch to zoom · Click organ</span>
            </div>
          </div>

          {/* Missing Model Warning */}
          {failedAssets.length > 0 ? (
            <div
              role="alert"
              className="border-b border-amber-400/25 bg-amber-500/10 px-4 py-2 text-xs text-amber-200"
            >
              Some anatomical GLB assets could not be loaded (
              {failedAssets.length} file
              {failedAssets.length === 1 ? "" : "s"} unavailable). Remaining
              structures and educational documentation remain accessible.
            </div>
          ) : null}

          {/* 3D Viewport */}
          <div className="relative h-[460px] w-full flex-1 bg-[#060D1B] sm:h-[540px]">
            {loadProgress > 0 && loadProgress < 100 ? (
              <div className="pointer-events-none absolute top-3 left-3 z-10 rounded-lg border border-cyan-400/30 bg-[#0B1728]/90 px-3 py-1.5 font-mono text-[11px] text-cyan-200">
                Loading 3D meshes: {loadProgress}%
              </div>
            ) : null}

            <WebGlErrorBoundary onReset={resetSelection}>
              <AnatomyCanvas
                visibleOrganIds={visibleOrganIds}
                selectedOrganId={selectedOrganId}
                hoveredOrganId={hoveredOrganId}
                opacityScale={opacityScale}
                autoRotate={autoRotate}
                reducedMotion={reducedMotion}
                cameraCommand={cameraCommand}
                onSelectOrgan={handleSelectOrgan}
                onHoverOrgan={setHoveredOrganId}
                onProgressChange={handleProgressChange}
              />
            </WebGlErrorBoundary>
          </div>

          {/* Bottom Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-cyan-400/15 bg-[#0B1728]/95 px-3 py-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 px-2.5 text-xs"
                onClick={() => issueCameraCommand("rotate-step")}
              >
                <RotateCw className="size-3.5" aria-hidden="true" />
                Rotate
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 px-2.5 text-xs"
                onClick={() => issueCameraCommand("zoom-in")}
              >
                <ZoomIn className="size-3.5" aria-hidden="true" />
                Zoom in
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 px-2.5 text-xs"
                onClick={() => issueCameraCommand("zoom-out")}
              >
                <ZoomOut className="size-3.5" aria-hidden="true" />
                Zoom out
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 px-2.5 text-xs"
                onClick={() => issueCameraCommand("reset")}
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Reset view
              </Button>
              <Button
                type="button"
                variant={autoRotate ? "default" : "outline"}
                size="sm"
                className="h-8 px-2.5 text-xs"
                aria-pressed={autoRotate}
                onClick={() => setAutoRotate((r) => !r)}
              >
                <Activity className="size-3.5" aria-hidden="true" />
                Auto rotate
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <SlidersHorizontal
                  className="size-3.5 text-cyan-300"
                  aria-hidden="true"
                />
                <span>Opacity</span>
                <input
                  type="range"
                  min={25}
                  max={100}
                  step={5}
                  value={Math.round(opacityScale * 100)}
                  onChange={(e) => setOpacityScale(Number(e.target.value) / 100)}
                  aria-label="Organ opacity percentage"
                  className="w-20 accent-cyan-400"
                />
                <span className="w-8 font-mono text-[11px] text-slate-400">
                  {Math.round(opacityScale * 100)}%
                </span>
              </label>

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 px-2.5 text-xs"
                onClick={toggleFullscreen}
              >
                {isFullscreen ? (
                  <>
                    <Minimize2 className="size-3.5" aria-hidden="true" />
                    Exit fullscreen
                  </>
                ) : (
                  <>
                    <Maximize2 className="size-3.5" aria-hidden="true" />
                    Fullscreen
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="h-8 px-3 text-xs"
                onClick={() => setVrInfoOpen(true)}
              >
                <Glasses className="size-3.5" aria-hidden="true" />
                View in VR
              </Button>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL — Selected Organ Information */}
        <Card className="border-cyan-400/20 bg-[#0B1728]/95">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <Badge variant="cyan" className="text-[10px]">
                {selectedOrgan ? `${selectedOrgan.system} System` : "Overview"}
              </Badge>
              {selectedOrgan ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-[11px]"
                  onClick={() => {
                    setSelectedOrganId(null);
                    issueCameraCommand("reset");
                  }}
                >
                  Full body
                </Button>
              ) : null}
            </div>
            <CardTitle className="mt-1 text-base text-slate-50">
              {selectedOrgan ? selectedOrgan.name : "Full Human Reference"}
            </CardTitle>
            <CardDescription className="text-xs">
              {selectedOrgan
                ? "Verified NIH HuBMAP CCF anatomical reference"
                : "Click any 3D organ or select a structure from the left layer panel."}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 text-xs">
            {selectedOrgan ? (
              <>
                <div className="space-y-1">
                  <p className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                    Anatomical Position
                  </p>
                  <p className="leading-relaxed text-slate-200">
                    {selectedOrgan.anatomicalPosition}
                  </p>
                </div>

                <div className="space-y-1">
                  <p className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                    General Biological Function
                  </p>
                  <p className="leading-relaxed text-slate-200">
                    {selectedOrgan.biologicalFunction}
                  </p>
                </div>

                <div className="space-y-1">
                  <p className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                    Educational Description
                  </p>
                  <p className="leading-relaxed text-slate-300">
                    {selectedOrgan.educationalDescription}
                  </p>
                </div>

                <div className="space-y-1.5 rounded-xl border border-cyan-400/15 bg-[#060D1B]/80 p-3">
                  <p className="font-mono text-[10px] tracking-wider text-cyan-300 uppercase">
                    Inspected Model Meshes
                  </p>
                  <p className="font-mono text-[11px] text-slate-400">
                    Asset: {selectedOrgan.modelFile}
                  </p>
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {selectedOrgan.verifiedMeshSamples.map((mesh) => (
                      <code
                        key={mesh}
                        className="rounded border border-slate-700 bg-[#0B1728] px-1.5 py-0.5 font-mono text-[10px] text-slate-200"
                      >
                        {mesh}
                      </code>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                    Source References
                  </p>
                  <div className="space-y-1">
                    {selectedOrgan.sourceReferences.map((ref) => (
                      <a
                        key={ref.url}
                        href={ref.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-2 rounded-lg border border-cyan-400/15 bg-[#060D1B] px-2.5 py-1.5 text-cyan-200 transition-colors hover:border-cyan-400/45"
                      >
                        <span className="truncate">{ref.label}</span>
                        <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-3 rounded-xl border border-cyan-400/15 bg-[#060D1B]/80 p-3 text-slate-300">
                <p>
                  All 17 mapped anatomical structures from the NIH Human
                  Reference Atlas are aligned to standard Visible Human spatial
                  coordinates.
                </p>
                <p>
                  Use the left system filters, click any structure in the scene,
                  or start the Guided Tour to inspect normal organ anatomy.
                </p>
              </div>
            )}

            <div className="border-t border-cyan-400/15 pt-3">
              <p className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                Related Educational Content
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Link
                  href="/knowledge"
                  className="inline-flex items-center gap-1 rounded-lg border border-teal-400/30 bg-teal-400/10 px-2.5 py-1.5 text-[11px] font-medium text-teal-200 hover:bg-teal-400/20"
                >
                  Nipah Knowledge Hub
                </Link>
                <Link
                  href="/datasets"
                  className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/25 bg-cyan-400/10 px-2.5 py-1.5 text-[11px] font-medium text-cyan-200 hover:bg-cyan-400/20"
                >
                  Dataset Registry
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* View in VR Trigger Info Modal (Expanded in Phase 6) */}
      {vrInfoOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="vr-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-cyan-400/25 bg-[#0F1E32] p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-400/15 text-cyan-300">
                  <Glasses className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    id="vr-dialog-title"
                    className="text-sm font-semibold text-slate-100"
                  >
                    View in VR (Irusu Mobile Companion)
                  </h2>
                  <p className="text-xs text-slate-400">
                    Optional standalone smartphone stereo viewer
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setVrInfoOpen(false)}
                aria-label="Close VR modal"
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            </div>

            <div className="mt-4 space-y-3 text-xs text-slate-300">
              <p>
                Desktop exploration works without VR hardware. Mobile
                stereoscopic VR and QR pairing are configured via{" "}
                <code className="rounded bg-[#060D1B] px-1.5 py-0.5 font-mono text-[11px] text-cyan-200">
                  NEXT_PUBLIC_VR_URL
                </code>
                .
              </p>
              <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-3 text-amber-200">
                {configuredVrUrl ? (
                  <span>Configured VR endpoint: {configuredVrUrl}</span>
                ) : (
                  <span>
                    NEXT_PUBLIC_VR_URL is not configured yet. Deploy the
                    standalone VR viewer to HTTPS to enable QR mobile launch.
                  </span>
                )}
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setVrInfoOpen(false)}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
