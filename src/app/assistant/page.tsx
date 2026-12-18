import { Suspense } from "react";
import { PageLoading } from "@/components/layout/page-loading";
import { UpcomingModulePage } from "@/components/workspace/upcoming-module-view";

export default function AssistantPage() {
  return (
    <Suspense fallback={<PageLoading label="Loading module status..." />}>
      <UpcomingModulePage
        routePath="/assistant"
        title="AI Assistant"
        description="Read-only MCP research assistance and guided workspace queries will arrive in a later phase."
      />
    </Suspense>
  );
}
