import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { McpWorkspaceSnapshot } from "@/lib/mcp/data-source";
import { createBioScopeMcpServer } from "@/lib/mcp/server";
import type {
  AssistantSourceRef,
  AssistantToolActivityEntry,
} from "@/types/database";

export interface McpSessionToolInfo {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export interface McpClientSession {
  client: Client;
  server: McpServer;
  activityLog: AssistantToolActivityEntry[];
  collectedSources: AssistantSourceRef[];
  listTools(): Promise<McpSessionToolInfo[]>;
  callTool(
    toolName: string,
    args?: Record<string, unknown>,
  ): Promise<{
    isError: boolean;
    parsedData: Record<string, unknown>;
    rawText: string;
  }>;
  close(): Promise<void>;
}

function extractSourcesFromPayload(
  toolName: string,
  payload: Record<string, unknown>,
): AssistantSourceRef[] {
  const refs: AssistantSourceRef[] = [];

  if (Array.isArray(payload.projects)) {
    for (const item of payload.projects.slice(0, 5)) {
      const rec = item as { title?: string };
      if (rec?.title) {
        refs.push({ title: rec.title, sourceType: "project" });
      }
    }
  }
  if (Array.isArray(payload.publications)) {
    for (const item of payload.publications.slice(0, 5)) {
      const rec = item as { title?: string; source_url?: string };
      if (rec?.title) {
        refs.push({
          title: rec.title,
          sourceType: "publication",
          url: rec.source_url,
        });
      }
    }
  }
  if (Array.isArray(payload.datasets)) {
    for (const item of payload.datasets.slice(0, 5)) {
      const rec = item as { name?: string; source_reference?: string };
      if (rec?.name) {
        refs.push({
          title: rec.name,
          sourceType: "dataset",
          url: rec.source_reference,
        });
      }
    }
  }
  if (payload.report && typeof payload.report === "object") {
    const rec = payload.report as { title?: string };
    if (rec?.title) {
      refs.push({ title: rec.title, sourceType: "report" });
    }
  } else if (toolName === "summarize_report" && typeof payload.title === "string") {
    refs.push({ title: payload.title, sourceType: "report" });
  }
  if (Array.isArray(payload.organs)) {
    for (const item of payload.organs.slice(0, 4)) {
      const rec = item as { name?: string; sourceUrls?: string[] };
      if (rec?.name) {
        refs.push({
          title: `${rec.name} (NIH HuBMAP CCF)`,
          sourceType: "anatomy",
          url: rec.sourceUrls?.[0],
        });
      }
    }
  }
  if (toolName === "explain_evaluation_metric" && typeof payload.metric === "string") {
    refs.push({ title: payload.metric, sourceType: "metric" });
  }

  return refs;
}

/**
 * Establishes a real paired InMemoryTransport connection between an MCP Client and McpServer.
 * Executes `initialize`, supports `tools/list` and `tools/call`, and enforces per-call timeouts.
 */
export async function createBioScopeMcpClientSession(
  snapshot: McpWorkspaceSnapshot,
  timeoutMs = 5000,
): Promise<McpClientSession> {
  const server = createBioScopeMcpServer(snapshot);
  const client = new Client(
    {
      name: "bioscope-ai-orchestrator-client",
      version: "1.0.0",
    },
    {
      capabilities: {},
    },
  );

  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  await client.connect(clientTransport);

  const activityLog: AssistantToolActivityEntry[] = [];
  const collectedSources: AssistantSourceRef[] = [];

  return {
    client,
    server,
    activityLog,
    collectedSources,
    async listTools() {
      const res = await client.listTools();
      return res.tools.map((t) => ({
        name: t.name,
        description: t.description ?? "",
        inputSchema: (t.inputSchema ?? { type: "object" }) as Record<
          string,
          unknown
        >,
      }));
    },
    async callTool(toolName, args = {}) {
      const startedAt = new Date().toISOString();
      let timerId: ReturnType<typeof setTimeout> | undefined;

      try {
        if (timeoutMs <= 0) {
          throw new Error(`MCP tool ${toolName} timed out after ${timeoutMs}ms`);
        }

        const resultPromise = client.callTool({
          name: toolName,
          arguments: args,
        });
        const timeoutPromise = new Promise<never>((_, reject) => {
          timerId = setTimeout(() => {
            reject(new Error(`MCP tool ${toolName} timed out after ${timeoutMs}ms`));
          }, timeoutMs);
        });

        const rawResult = await Promise.race([resultPromise, timeoutPromise]);
        if (timerId) clearTimeout(timerId);

        const completedAt = new Date().toISOString();
        const contentArray = Array.isArray(rawResult.content)
          ? rawResult.content
          : [];
        const firstTextItem = contentArray.find(
          (item): item is { type: "text"; text: string } =>
            typeof item === "object" &&
            item !== null &&
            "type" in item &&
            item.type === "text" &&
            "text" in item,
        );
        const rawText = firstTextItem?.text ?? "{}";

        let parsedData: Record<string, unknown> = {};
        try {
          parsedData = JSON.parse(rawText) as Record<string, unknown>;
        } catch {
          parsedData = { text: rawText };
        }

        const isError = Boolean(rawResult.isError);
        const recordCount =
          typeof parsedData.recordCount === "number" ? parsedData.recordCount : 0;

        const summary = isError
          ? String(parsedData.error ?? "Authorisation or validation error")
          : `Returned ${recordCount} authorised record${recordCount === 1 ? "" : "s"} via MCP`;

        activityLog.push({
          toolName,
          status: isError ? "blocked" : "completed",
          startedAt,
          completedAt,
          recordCount,
          sanitizedSummary: summary,
        });

        if (!isError) {
          for (const source of extractSourcesFromPayload(toolName, parsedData)) {
            if (
              !collectedSources.some(
                (existing) =>
                  existing.title === source.title &&
                  existing.sourceType === source.sourceType,
              )
            ) {
              collectedSources.push(source);
            }
          }
        }

        return { isError, parsedData, rawText };
      } catch (err) {
        if (timerId) clearTimeout(timerId);
        const completedAt = new Date().toISOString();
        const isTimeout =
          err instanceof Error && err.message.toLowerCase().includes("timed out");
        const message =
          err instanceof Error ? err.message : "Unexpected MCP execution failure";

        activityLog.push({
          toolName,
          status: isTimeout ? "timeout" : "error",
          startedAt,
          completedAt,
          recordCount: 0,
          sanitizedSummary: message,
        });

        return {
          isError: true,
          parsedData: { error: message },
          rawText: JSON.stringify({ error: message }),
        };
      }
    },
    async close() {
      await client.close().catch(() => undefined);
      await server.close().catch(() => undefined);
    },
  };
}
