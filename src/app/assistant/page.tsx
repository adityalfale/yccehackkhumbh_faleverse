import { Suspense } from "react";
import {
  AiAssistantView,
  type UiConversation,
} from "@/components/assistant/ai-assistant-view";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { PageLoading } from "@/components/layout/page-loading";
import { requireAuthenticatedContext } from "@/lib/auth/server";
import { isGeminiConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function AssistantContent() {
  const { user, profile, preferences, isDemoMode, demoSession } =
    await requireAuthenticatedContext("/assistant");
  const geminiConfigured = isGeminiConfigured();

  let initialConversations: UiConversation[] = [];
  if (!isDemoMode && profile) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const [{ data: convs }, { data: msgs }] = await Promise.all([
        supabase
          .from("assistant_conversations")
          .select("*")
          .order("updated_at", { ascending: false })
          .limit(20),
        supabase
          .from("assistant_messages")
          .select("*")
          .order("created_at", { ascending: true })
          .limit(200),
      ]);

      const msgMap = new Map<string, UiConversation["messages"]>();
      for (const m of msgs ?? []) {
        const list = msgMap.get(m.conversation_id) ?? [];
        list.push({
          id: m.id,
          role: m.role,
          content: m.content,
          createdAt: m.created_at,
          toolActivity: m.tool_activity ?? [],
          sources: m.sources ?? [],
        });
        msgMap.set(m.conversation_id, list);
      }

      initialConversations = (convs ?? []).map((c) => ({
        id: c.id,
        title: c.title,
        updatedAt: c.updated_at,
        messages: msgMap.get(c.id) ?? [],
      }));
    }
  }

  return (
    <DashboardShell
      pageTitle="AI Research Assistant"
      pageSubtitle="Read-only MCP tool orchestration & evidence-grounded synthesis"
      userEmail={user?.email ?? demoSession?.email ?? ""}
      userName={profile?.full_name ?? demoSession?.fullName ?? null}
      role={profile?.role ?? demoSession?.role ?? null}
      reducedMotion={preferences?.reduced_motion ?? false}
      isDemoMode={isDemoMode}
      demoSession={demoSession}
    >
      <AiAssistantView
        geminiConfigured={geminiConfigured}
        isDemoMode={isDemoMode}
        demoSession={demoSession}
        initialConversations={initialConversations}
      />
    </DashboardShell>
  );
}

export default function AssistantPage() {
  return (
    <Suspense fallback={<PageLoading label="Loading AI Research Assistant..." />}>
      <AssistantContent />
    </Suspense>
  );
}
