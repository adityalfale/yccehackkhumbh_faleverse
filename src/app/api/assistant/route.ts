import { NextResponse } from "next/server";
import { z } from "zod";
import {
  invokeReadOnlyMcpTool,
  runAiResearchOrchestrator,
} from "@/lib/ai/orchestrator";
import {
  getAuthenticatedContext,
  getDashboardWorkspaceData,
  getPhase5EvidenceData,
} from "@/lib/auth/server";
import type { McpWorkspaceSnapshot } from "@/lib/mcp/data-source";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { BIOSCOPE_MCP_TOOLS, type McpToolName } from "@/services/mcp-tools";

const demoContextSchema = z.object({
  projects: z.array(z.any()).max(50).default([]),
  publications: z.array(z.any()).max(50).default([]),
  datasetMetadata: z.array(z.any()).max(50).default([]),
  researchNotes: z.array(z.any()).max(50).default([]),
  surveillanceRecords: z.array(z.any()).max(200).default([]),
  reportMetrics: z.array(z.any()).max(50).default([]),
  reports: z.array(z.any()).max(50).default([]),
  activityLogs: z.array(z.any()).max(50).default([]),
});

const assistantPostSchema = z.object({
  mode: z.enum(["chat", "mcp_tool"]).default("chat"),
  message: z.string().max(1500).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(1500),
      }),
    )
    .max(12)
    .default([]),
  toolName: z.string().optional(),
  toolArgs: z.record(z.string(), z.unknown()).optional(),
  conversationId: z.string().uuid().optional(),
  externalAiConsent: z.boolean().default(false),
  demoWorkspace: demoContextSchema.optional(),
});

async function buildAuthorizedSnapshot(
  requestDemoWorkspace: z.infer<typeof demoContextSchema> | undefined,
): Promise<McpWorkspaceSnapshot | null> {
  const ctx = await getAuthenticatedContext();

  if (ctx.isDemoMode && ctx.demoSession) {
    // Strictly isolate demo mode to client-supplied demo workspace records; never read Supabase rows.
    const safeDemo = requestDemoWorkspace ?? {
      projects: [],
      publications: [],
      datasetMetadata: [],
      researchNotes: [],
      surveillanceRecords: [],
      reportMetrics: [],
      reports: [],
      activityLogs: [],
    };
    return {
      authContext: {
        userId: ctx.demoSession.sessionId,
        role: ctx.demoSession.role,
        isDemoMode: true,
      },
      projects: safeDemo.projects,
      publications: safeDemo.publications,
      datasetMetadata: safeDemo.datasetMetadata,
      researchNotes: safeDemo.researchNotes,
      surveillanceRecords: safeDemo.surveillanceRecords,
      reportMetrics: safeDemo.reportMetrics,
      reports: safeDemo.reports,
      activityLogs: safeDemo.activityLogs,
    };
  }

  if (!ctx.user || !ctx.profile || !ctx.profile.is_active) {
    return null;
  }

  const [dashboard, evidence] = await Promise.all([
    getDashboardWorkspaceData(ctx.profile),
    getPhase5EvidenceData(ctx.profile),
  ]);

  const supabase = await createSupabaseServerClient();
  let researchNotes: McpWorkspaceSnapshot["researchNotes"] = [];
  if (supabase) {
    const notesRes = await supabase
      .from("research_notes")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(40);
    researchNotes = notesRes.data ?? [];
  }

  return {
    authContext: {
      userId: ctx.profile.id,
      role: ctx.profile.role,
      isDemoMode: false,
    },
    projects: evidence.projects,
    publications: evidence.publications,
    datasetMetadata: evidence.datasets,
    researchNotes,
    surveillanceRecords: evidence.surveillance,
    reportMetrics: evidence.metrics,
    reports: evidence.reports,
    activityLogs: dashboard.activityLogs,
  };
}

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (ctx.isDemoMode && ctx.demoSession) {
    return NextResponse.json({
      mode: "demo",
      conversations: [],
    });
  }
  if (!ctx.user || !ctx.profile || !ctx.profile.is_active) {
    return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ mode: "authenticated", conversations: [] });
  }

  const { data: conversations } = await supabase
    .from("assistant_conversations")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(30);

  const { data: messages } = await supabase
    .from("assistant_messages")
    .select("*")
    .order("created_at", { ascending: true })
    .limit(200);

  return NextResponse.json({
    mode: "authenticated",
    conversations: conversations ?? [],
    messages: messages ?? [],
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = assistantPostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request parameters", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const snapshot = await buildAuthorizedSnapshot(parsed.data.demoWorkspace);
  if (!snapshot) {
    return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  }

  if (parsed.data.mode === "mcp_tool") {
    const requestedTool = parsed.data.toolName as McpToolName | undefined;
    const isKnown = BIOSCOPE_MCP_TOOLS.some((t) => t.name === requestedTool);
    if (!requestedTool || !isKnown) {
      return NextResponse.json(
        { error: "Unknown read-only MCP tool requested." },
        { status: 400 },
      );
    }

    const result = await invokeReadOnlyMcpTool({
      snapshot,
      toolName: requestedTool,
      args: parsed.data.toolArgs,
    });
    return NextResponse.json(result);
  }

  const message = (parsed.data.message ?? "").trim();
  if (!message) {
    return NextResponse.json(
      { error: "Prompt message cannot be empty." },
      { status: 400 },
    );
  }

  const result = await runAiResearchOrchestrator({
    message,
    history: parsed.data.history,
    snapshot,
    externalAiConsent: parsed.data.externalAiConsent,
  });

  // Persist user & assistant turns cleanly to Supabase when authenticated (never for demo mode)
  if (!snapshot.authContext.isDemoMode && result.answer) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      let activeConvId = parsed.data.conversationId;
      if (!activeConvId) {
        const { data: createdConv } = await supabase
          .from("assistant_conversations")
          .insert({
            user_id: snapshot.authContext.userId,
            title: message.slice(0, 80),
          })
          .select("id")
          .single();
        activeConvId = createdConv?.id;
      }
      if (activeConvId) {
        await supabase.from("assistant_messages").insert([
          {
            conversation_id: activeConvId,
            user_id: snapshot.authContext.userId,
            role: "user",
            content: message,
            tool_activity: [],
            sources: [],
          },
          {
            conversation_id: activeConvId,
            user_id: snapshot.authContext.userId,
            role: "assistant",
            content: result.answer,
            tool_activity: result.toolActivity,
            sources: result.sources,
          },
        ]);
      }
      return NextResponse.json({
        ...result,
        conversationId: activeConvId,
      });
    }
  }

  return NextResponse.json(result);
}

export async function DELETE(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (ctx.isDemoMode) {
    return NextResponse.json({ deleted: true });
  }
  if (!ctx.user || !ctx.profile) {
    return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const conversationId = searchParams.get("conversationId") ?? "";
  if (!z.string().uuid().safeParse(conversationId).success) {
    return NextResponse.json({ error: "Invalid conversationId" }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ deleted: false });
  }

  await supabase
    .from("assistant_conversations")
    .delete()
    .eq("id", conversationId)
    .eq("user_id", ctx.profile.id);

  return NextResponse.json({ deleted: true });
}
