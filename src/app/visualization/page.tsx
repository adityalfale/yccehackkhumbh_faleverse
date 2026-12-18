import { Suspense } from "react";
import { PageLoading } from "@/components/layout/page-loading";
import { UpcomingModulePage } from "@/components/workspace/upcoming-module-view";

export default function VisualizationPage() {
  return (
    <Suspense fallback={<PageLoading label="Loading module status..." />}>
      <UpcomingModulePage
        routePath="/visualization"
        title="3D Visualisation"
        description="Interactive educational anatomy and optional smartphone stereo viewing will arrive in a later phase."
      />
    </Suspense>
  );
}
