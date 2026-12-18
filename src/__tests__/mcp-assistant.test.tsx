import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AiAssistantView } from "@/components/assistant/ai-assistant-view";
import {
  invokeReadOnlyMcpTool,
  runAiResearchOrchestrator,
} from "@/lib/ai/orchestrator";
import { createBioScopeMcpClientSession } from "@/lib/mcp/client";
import type { McpWorkspaceSnapshot } from "@/lib/mcp/data-source";

function buildTestSnapshot(
  overrides?: Partial<McpWorkspaceSnapshot>,
): McpWorkspaceSnapshot {
  return {
    authContext: {
      userId: "user-alpha",
      role: "researcher",
      isDemoMode: false,
    },
    projects: [
      {
        id: "proj-1",
        owner_id: "user-alpha",
        title: "Kerala Nipah Surveillance Archive",
        slug: "kerala-nipah-archive",
        description: "Aggregate literature and regional public counts",
        research_domain: "epidemiology_aggregate",
        status: "active",
        created_at: "2026-12-18T08:00:00.000Z",
        updated_at: "2026-12-18T09:00:00.000Z",
      },
    ],
    publications: [
      {
        id: "pub-1",
        project_id: "proj-1",
        owner_id: "user-alpha",
        title: "WHO Nipah Virus Fact Sheet",
        source_org: "WHO",
        publication_date: "2018-05-30",
        source_url: "https://www.who.int/news-room/fact-sheets/detail/nipah-virus",
        category: "overview",
        summary: "Authoritative public health overview.",
        last_reviewed_date: "2026-12-18",
        created_at: "2026-12-18T08:00:00.000Z",
        updated_at: "2026-12-18T08:00:00.000Z",
      },
    ],
    datasetMetadata: [],
    researchNotes: [],
    surveillanceRecords: [],
    reportMetrics: [],
    reports: [
      {
        id: "rep-1",
        project_id: "proj-1",
        author_id: "user-alpha",
        title: "Annual Nipah Evidence Brief",
        summary: "Summary of verified WHO publications.",
        report_type: "aggregate_summary",
        visibility: "private",
        is_exportable: true,
        aggregate_metadata: {},
        published_at: null,
        created_at: "2026-12-18T08:00:00.000Z",
        updated_at: "2026-12-18T09:00:00.000Z",
      },
    ],
    activityLogs: [
      {
        id: "act-1",
        actor_id: "user-alpha",
        action: "project.create",
        resource_type: "project",
        resource_id: "proj-1",
        metadata: {},
        created_at: "2026-12-18T08:00:00.000Z",
      },
    ],
    ...overrides,
  };
}

describe("Phase 7 real MCP Client/Server & AI Research Assistant", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
  });

  it("connects MCP Client to McpServer over InMemoryTransport and executes tools/list & tools/call", async () => {
    const session = await createBioScopeMcpClientSession(buildTestSnapshot());
    try {
      const tools = await session.listTools();
      expect(tools).toHaveLength(11);
      expect(tools.map((t) => t.name)).toContain("list_research_projects");
      expect(tools.map((t) => t.name)).toContain("explain_evaluation_metric");
      expect(tools.map((t) => t.name)).toContain("get_anatomy_information");

      const projRes = await session.callTool("list_research_projects", {});
      expect(projRes.isError).toBe(false);
      expect(projRes.parsedData.recordCount).toBe(1);
      expect(
        (projRes.parsedData.projects as { title: string }[])[0].title,
      ).toBe("Kerala Nipah Surveillance Archive");

      const metricRes = await session.callTool("explain_evaluation_metric", {
        metric: "auroc",
      });
      expect(metricRes.isError).toBe(false);
      expect(String(metricRes.parsedData.metric)).toContain("Receiver");
      expect(String(metricRes.parsedData.explanation)).toContain("classifier");

      const anatomyRes = await session.callTool("get_anatomy_information", {
        organQuery: "lung",
      });
      expect(anatomyRes.isError).toBe(false);
      expect(anatomyRes.parsedData.recordCount).toBeGreaterThanOrEqual(2);

      // Verify MCP activity & sources telemetry recorded
      expect(session.activityLog).toHaveLength(3);
      expect(session.collectedSources.length).toBeGreaterThanOrEqual(2);
    } finally {
      await session.close();
    }
  });

  it("enforces authorisation, missing records, parameter validation, demo isolation, and timeouts", async () => {
    // Unauthorised caller blocked at MCP server tool handler
    const blocked = await invokeReadOnlyMcpTool({
      snapshot: buildTestSnapshot({
        authContext: { userId: "anon", role: null, isDemoMode: false },
      }),
      toolName: "list_research_projects",
    });
    expect(blocked.isError).toBe(true);
    expect(blocked.toolActivity[0]?.status).toBe("blocked");

    // Demo mode isolated strictly to demo snapshot
    const demoEmpty = await invokeReadOnlyMcpTool({
      snapshot: buildTestSnapshot({
        authContext: {
          userId: "demo-session-123",
          role: "researcher",
          isDemoMode: true,
        },
        projects: [],
        reports: [],
      }),
      toolName: "summarize_report",
    });
    expect(demoEmpty.isError).toBe(false);
    expect(demoEmpty.data.recordCount).toBe(0);
    expect(demoEmpty.data.missingFields).toBeDefined();

    // Timeout guard triggers cleanly when timeout is exceeded
    const timedOut = await invokeReadOnlyMcpTool({
      snapshot: buildTestSnapshot(),
      toolName: "list_research_projects",
      timeoutMs: 0,
    });
    expect(timedOut.isError).toBe(true);
    expect(timedOut.toolActivity[0]?.status).toBe("timeout");
  });

  it("never fabricates AI responses when GEMINI_API_KEY is missing and requires external consent", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const noKeyResult = await runAiResearchOrchestrator({
      message: "Show my current research projects.",
      history: [],
      snapshot: buildTestSnapshot(),
      externalAiConsent: true,
    });
    expect(noKeyResult.configured).toBe(false);
    expect(noKeyResult.mcpReady).toBe(true);
    expect(noKeyResult.answer).toBeNull();
    expect(noKeyResult.availableTools).toHaveLength(11);
    expect(noKeyResult.notice).toContain("GEMINI_API_KEY");

    vi.stubEnv("GEMINI_API_KEY", "dummy-non-empty-server-key");
    const noConsentResult = await runAiResearchOrchestrator({
      message: "Summarise my latest research report.",
      history: [],
      snapshot: buildTestSnapshot(),
      externalAiConsent: false,
    });
    expect(noConsentResult.configured).toBe(true);
    expect(noConsentResult.consentRequired).toBe(true);
    expect(noConsentResult.answer).toBeNull();
  });

  it("renders three-panel AiAssistantView with honest missing-key banner and conversation controls", () => {
    render(
      <AiAssistantView
        geminiConfigured={false}
        isDemoMode={true}
        demoSession={{
          sessionId: "demo-1",
          fullName: "Demo Researcher",
          email: "demo@bioscope.org",
          role: "researcher",
          createdAt: "2026-12-18T10:00:00.000Z",
        }}
      />,
    );

    expect(
      screen.getByText(/AI service configuration required \(GEMINI_API_KEY not set\)/i),
    ).toBeDefined();
    expect(screen.getByText("11 Read-Only MCP Tools Active")).toBeDefined();
    expect(screen.getByRole("button", { name: /New/i })).toBeDefined();
    expect(
      screen.getByRole("button", { name: /Run MCP Tool/i }),
    ).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: /New/i }));
    expect(screen.getByText("New Research Session")).toBeDefined();
  });
});
