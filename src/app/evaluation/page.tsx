import { Suspense } from "react";
import { PageLoading } from "@/components/layout/page-loading";
import { UpcomingModulePage } from "@/components/workspace/upcoming-module-view";

export default function EvaluationPage() {
  return (
    <Suspense fallback={<PageLoading label="Loading module status..." />}>
      <UpcomingModulePage
        routePath="/evaluation"
        title="Evaluation Reports"
        description="Aggregate report authoring, comparison, and export tooling will arrive in a later phase."
      />
    </Suspense>
  );
}
