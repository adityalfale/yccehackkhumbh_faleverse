"use client";

import {
  AlertTriangle,
  Bot,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  FileText,
  History,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Square,
  Terminal,
  Trash2,
  Wrench,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { DemoSession } from "@/lib/demo/session";
import { readDemoWorkspace } from "@/lib/demo/storage";
import { cn } from "@/lib/utils";
import { BIOSCOPE_MCP_TOOLS, type McpToolName } from "@/services/mcp-tools";
import type {
  AssistantSourceRef,
  AssistantToolActivityEntry,
} from "@/types/database";

export interface UiChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  toolActivity?: AssistantToolActivityEntry[];
  sources?: AssistantSourceRef[];
}

export interface UiConversation {
  id: string;
  title: string;
  updatedAt: string;
  messages: UiChatMessage[];
}

export interface AiAssistantViewProps {
  geminiConfigured: boolean;
  isDemoMode: boolean;
  demoSession?: DemoSession | null;
  initialConversations?: UiConversation[];
}

const SUGGESTED_PROMPTS = [
  "Show my current research projects.",
  "Summarise my latest research report.",
  "Explain AUROC in simple language.",
  "Compare the published results in these reports.",
  "Show my saved research publications.",
  "Explain the normal function of the lungs.",
  "What information is missing from my report?",
  "Show my recent research activity.",
];

const CHAR_LIMIT = 1500;

function getDemoChatStorageKey(sessionId: string): string {
  return `bioscope_demo_assistant_v1:${sessionId}`;
}

function renderFormattedContent(content: string) {
  const segments = content.split(/(```[\s\S]*?```)/g);
  return segments.map((part, idx) => {
    if (part.startsWith("```") && part.endsWith("```")) {
      const clean = part.replace(/^```[^\n]*\n?/, "").replace(/```$/, "");
      return (
        <pre
          key={idx}
          className="my-2 overflow-x-auto rounded-lg border border-cyan-400/20 bg-[#060D1B] p-3 font-mono text-[11px] text-cyan-100"
        >
          <code>{clean}</code>
        </pre>
      );
    }
    return (
      <div key={idx} className="whitespace-pre-wrap leading-relaxed">
        {part}
      </div>
    );
  });
}

export function AiAssistantView({
  geminiConfigured,
  isDemoMode,
  demoSession = null,
  initialConversations = [],
}: AiAssistantViewProps) {
  const [conversations, setConversations] = useState<UiConversation[]>(
    initialConversations,
  );
  const [activeId, setActiveId] = useState<string | null>(
    initialConversations[0]?.id ?? null,
  );
  const [historySearch, setHistorySearch] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [externalConsent, setExternalConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedTool, setSelectedTool] = useState<McpToolName>(
    "list_research_projects",
  );
  const [toolQueryArg, setToolQueryArg] = useState("");
  const [liveActivity, setLiveActivity] = useState<AssistantToolActivityEntry[]>(
    [],
  );
  const [liveSources, setLiveSources] = useState<AssistantSourceRef[]>([]);
  const [expandedActivityIdx, setExpandedActivityIdx] = useState<number | null>(0);
  const [directToolOutput, setDirectToolOutput] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  // Hydrate isolated demo conversations asynchronously after hydration
  useEffect(() => {
    if (!isDemoMode || !demoSession || typeof window === "undefined") {
      return;
    }
    const raw = window.localStorage.getItem(
      getDemoChatStorageKey(demoSession.sessionId),
    );
    if (!raw) return;

    queueMicrotask(() => {
      try {
        const parsed = JSON.parse(raw) as UiConversation[];
        if (Array.isArray(parsed)) {
          setConversations(parsed);
          setActiveId(parsed[0]?.id ?? null);
        }
      } catch {
        // Ignore malformed localStorage cleanly
      }
    });
  }, [isDemoMode, demoSession]);

  function persistDemoConversations(next: UiConversation[]) {
    if (!isDemoMode || !demoSession || typeof window === "undefined") return;
    window.localStorage.setItem(
      getDemoChatStorageKey(demoSession.sessionId),
      JSON.stringify(next),
    );
  }

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId],
  );

  const filteredConversations = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.content.toLowerCase().includes(q)),
    );
  }, [conversations, historySearch]);

  function buildDemoPayload() {
    if (!isDemoMode || !demoSession) return undefined;
    const state = readDemoWorkspace(demoSession);
    return {
      projects: state.projects,
      publications: state.publications,
      datasetMetadata: state.datasetMetadata,
      researchNotes: state.researchNotes,
      surveillanceRecords: state.surveillanceRecords,
      reportMetrics: state.reportMetrics,
      reports: state.reports,
      activityLogs: state.activityLogs,
    };
  }

  function startNewConversation() {
    const id =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `conv-${Date.now()}`;
    const created: UiConversation = {
      id,
      title: "New Research Session",
      updatedAt: new Date().toISOString(),
      messages: [],
    };
    const next = [created, ...conversations];
    setConversations(next);
    setActiveId(id);
    persistDemoConversations(next);
    setStatusNotice(null);
  }

  async function deleteConversation(id: string) {
    const next = conversations.filter((c) => c.id !== id);
    setConversations(next);
    if (activeId === id) {
      setActiveId(next[0]?.id ?? null);
    }
    setConfirmDeleteId(null);
    persistDemoConversations(next);

    if (!isDemoMode) {
      await fetch(`/api/assistant?conversationId=${encodeURIComponent(id)}`, {
        method: "DELETE",
      }).catch(() => undefined);
    }
  }

  async function handleRunDirectTool() {
    setSending(true);
    setStatusNotice(null);
    setDirectToolOutput(null);

    const toolArgs: Record<string, unknown> = {};
    if (toolQueryArg.trim()) {
      if (selectedTool === "search_publications") {
        toolArgs.query = toolQueryArg.trim();
      } else if (selectedTool === "get_anatomy_information") {
        toolArgs.organQuery = toolQueryArg.trim();
      } else if (
        selectedTool === "get_research_report" ||
        selectedTool === "summarize_report"
      ) {
        toolArgs.reportIdOrQuery = toolQueryArg.trim();
      } else if (selectedTool === "get_project_details") {
        toolArgs.projectId = toolQueryArg.trim();
      } else if (selectedTool === "explain_evaluation_metric") {
        const lower = toolQueryArg.trim().toLowerCase();
        if (["auroc", "recall", "precision", "f1"].includes(lower)) {
          toolArgs.metric = lower;
        }
      }
    }

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "mcp_tool",
          toolName: selectedTool,
          toolArgs,
          demoWorkspace: buildDemoPayload(),
        }),
      });
      const json = (await response.json()) as {
        error?: string;
        data?: unknown;
        toolActivity?: AssistantToolActivityEntry[];
        sources?: AssistantSourceRef[];
      };

      if (!response.ok) {
        setStatusNotice(json.error || "MCP tool invocation failed.");
      } else {
        setLiveActivity(json.toolActivity ?? []);
        setLiveSources(json.sources ?? []);
        setExpandedActivityIdx(0);
        setDirectToolOutput(JSON.stringify(json.data ?? {}, null, 2));
      }
    } catch {
      setStatusNotice("Unable to reach the BioScope MCP service endpoint.");
    } finally {
      setSending(false);
    }
  }

  async function submitPrompt(promptText: string) {
    const cleanPrompt = promptText.trim().slice(0, CHAR_LIMIT);
    if (!cleanPrompt || sending) return;

    let targetConv = activeConversation;
    let workingConversations = conversations;
    if (!targetConv) {
      const id =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `conv-${Date.now()}`;
      targetConv = {
        id,
        title: cleanPrompt.slice(0, 60),
        updatedAt: new Date().toISOString(),
        messages: [],
      };
      workingConversations = [targetConv, ...conversations];
      setActiveId(id);
    }

    const userMsg: UiChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: cleanPrompt,
      createdAt: new Date().toISOString(),
    };

    const withUser = workingConversations.map((c) =>
      c.id === targetConv.id
        ? {
            ...c,
            title: c.messages.length === 0 ? cleanPrompt.slice(0, 60) : c.title,
            updatedAt: new Date().toISOString(),
            messages: [...c.messages, userMsg],
          }
        : c,
    );
    setConversations(withUser);
    persistDemoConversations(withUser);
    setDraft("");
    setStatusNotice(null);

    const controller = new AbortController();
    abortRef.current = controller;
    setSending(true);

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "chat",
          message: cleanPrompt,
          history: targetConv.messages.slice(-8).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          conversationId: !isDemoMode ? targetConv.id : undefined,
          externalAiConsent: externalConsent,
          demoWorkspace: buildDemoPayload(),
        }),
      });

      const json = (await res.json()) as {
        error?: string;
        configured?: boolean;
        consentRequired?: boolean;
        answer?: string | null;
        notice?: string;
        toolActivity?: AssistantToolActivityEntry[];
        sources?: AssistantSourceRef[];
      };

      setLiveActivity(json.toolActivity ?? []);
      setLiveSources(json.sources ?? []);
      setExpandedActivityIdx(0);

      if (!res.ok) {
        setStatusNotice(json.error || "Assistant request failed.");
        return;
      }

      if (json.notice) {
        setStatusNotice(json.notice);
      }

      if (json.answer) {
        const assistantMsg: UiChatMessage = {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: json.answer,
          createdAt: new Date().toISOString(),
          toolActivity: json.toolActivity ?? [],
          sources: json.sources ?? [],
        };
        const updated = withUser.map((c) =>
          c.id === targetConv.id
            ? {
                ...c,
                updatedAt: new Date().toISOString(),
                messages: [...c.messages, assistantMsg],
              }
            : c,
        );
        setConversations(updated);
        persistDemoConversations(updated);
      }
    } catch (err) {
      if ((err as Error)?.name === "AbortError") {
        setStatusNotice("Generation stopped by user.");
      } else {
        setStatusNotice("Network or server error calling the AI assistant.");
      }
    } finally {
      abortRef.current = null;
      setSending(false);
    }
  }

  function handleRetryLast() {
    if (!activeConversation) return;
    const lastUser = [...activeConversation.messages]
      .reverse()
      .find((m) => m.role === "user");
    if (lastUser) {
      void submitPrompt(lastUser.content);
    }
  }

  async function handleCopyMessage(id: string, text: string) {
    if (!navigator.clipboard) return;
    await navigator.clipboard.writeText(text).catch(() => undefined);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1800);
  }

  return (
    <div className="space-y-4">
      {/* Honest Configuration / MCP Protocol Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-400/20 bg-[#0B1728]/95 px-4 py-3 text-xs">
        <div className="flex items-center gap-2.5 text-slate-200">
          <Bot className="size-4 shrink-0 text-cyan-300" aria-hidden="true" />
          <span>
            Grounded over <strong>Model Context Protocol (MCP)</strong> using 11
            read-only Zod tools over{" "}
            <code className="rounded bg-[#060D1B] px-1 py-0.5 font-mono text-[11px] text-cyan-200">
              InMemoryTransport
            </code>
            .
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="teal">11 Read-Only MCP Tools Active</Badge>
          {geminiConfigured ? (
            <Badge variant="cyan">Gemini API Ready</Badge>
          ) : (
            <Badge variant="amber">AI Service Configuration Required</Badge>
          )}
        </div>
      </div>

      {!geminiConfigured ? (
        <div
          role="status"
          className="flex flex-wrap items-start gap-3 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3.5 text-xs text-amber-100"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-300" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold text-amber-200">
              AI service configuration required (GEMINI_API_KEY not set)
            </p>
            <p className="text-amber-100/90">
              Natural-language AI synthesis is disabled until{" "}
              <code className="rounded bg-[#060D1B] px-1 py-0.5 font-mono text-[11px]">
                GEMINI_API_KEY
              </code>{" "}
              is configured in server environment variables. BioScope never
              generates fake AI replies. Use the interactive{" "}
              <strong>Direct MCP Tool Runner</strong> below to query your
              authorised workspace records over MCP right now.
            </p>
          </div>
        </div>
      ) : null}

      {/* Three-Panel Workspace */}
      <div className="grid gap-4 xl:grid-cols-[260px_minmax(0,1fr)_320px]">
        {/* LEFT PANEL — Conversations */}
        <Card className="border-cyan-400/20 bg-[#0B1728]/95">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <History className="size-4 text-cyan-300" aria-hidden="true" />
                Sessions
              </CardTitle>
              <Button
                type="button"
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={startNewConversation}
              >
                <Plus className="size-3.5" aria-hidden="true" />
                New
              </Button>
            </div>
            <div className="relative pt-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <label htmlFor="conversation-search" className="sr-only">
                Search conversation history
              </label>
              <input
                id="conversation-search"
                type="search"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search history..."
                className="h-8 w-full rounded-lg border border-cyan-400/20 bg-[#060D1B] pr-2 pl-8 text-xs text-slate-100 placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </CardHeader>
          <CardContent className="max-h-[460px] space-y-1.5 overflow-y-auto">
            {filteredConversations.length === 0 ? (
              <p className="rounded-lg border border-slate-800 bg-[#060D1B] p-3 text-center text-xs text-slate-400">
                No saved conversations yet. Start a new research session.
              </p>
            ) : (
              filteredConversations.map((conv) => {
                const isActive = conv.id === activeId;
                return (
                  <div
                    key={conv.id}
                    className={cn(
                      "rounded-lg border p-2 text-xs transition-colors",
                      isActive
                        ? "border-cyan-400/45 bg-cyan-400/12 text-cyan-100"
                        : "border-slate-800 bg-[#060D1B]/75 text-slate-300",
                    )}
                  >
                    <div className="flex items-start justify-between gap-1.5">
                      <button
                        type="button"
                        onClick={() => setActiveId(conv.id)}
                        className="min-w-0 flex-1 truncate text-left font-medium"
                      >
                        {conv.title}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDeleteId(
                            confirmDeleteId === conv.id ? null : conv.id,
                          )
                        }
                        aria-label={`Delete conversation ${conv.title}`}
                        className="text-slate-400 hover:text-red-300"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    {confirmDeleteId === conv.id ? (
                      <div className="mt-2 flex items-center justify-end gap-1.5 border-t border-slate-800 pt-1.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-6 px-2 text-[10px]"
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancel
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          className="h-6 px-2 text-[10px]"
                          onClick={() => void deleteConversation(conv.id)}
                        >
                          Confirm delete
                        </Button>
                      </div>
                    ) : null}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* CENTRE PANEL — Chat + Direct MCP Tool Runner + Input */}
        <Card className="flex min-w-0 flex-col border-cyan-400/20 bg-[#0B1728]/95">
          <CardHeader className="border-b border-cyan-400/15 pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-sm">
                  Nipah Research Intelligence Chat
                </CardTitle>
                <CardDescription className="text-xs">
                  Grounded exclusively in verified MCP workspace tools and
                  authoritative public references.
                </CardDescription>
              </div>
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-cyan-400/20 bg-[#060D1B] px-2.5 py-1.5 text-[11px] text-slate-200">
                <input
                  type="checkbox"
                  checked={externalConsent}
                  onChange={(e) => setExternalConsent(e.target.checked)}
                  className="size-3.5 accent-cyan-400"
                />
                <span>Allow external Gemini synthesis</span>
              </label>
            </div>
          </CardHeader>

          <CardContent className="flex flex-1 flex-col justify-between gap-4 pt-4">
            {/* Suggested Prompts */}
            <div className="space-y-1.5">
              <p className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                Suggested Research Prompts
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => setDraft(prompt)}
                    className="rounded-full border border-cyan-400/20 bg-[#060D1B] px-2.5 py-1 text-[11px] text-slate-200 transition-colors hover:border-cyan-400/50 hover:text-cyan-200"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>

            {/* Conversation Stream */}
            <div className="max-h-[340px] min-h-[180px] space-y-3 overflow-y-auto rounded-xl border border-cyan-400/15 bg-[#060D1B]/80 p-3.5 text-xs">
              {!activeConversation || activeConversation.messages.length === 0 ? (
                <div className="flex h-full min-h-[140px] flex-col items-center justify-center gap-2 text-center text-slate-400">
                  <ShieldAlert className="size-5 text-cyan-300" aria-hidden="true" />
                  <p className="max-w-md">
                    Ask a question about your research projects, saved Nipah
                    publications, imported surveillance summaries, or evaluation
                    metrics—or invoke any read-only MCP tool directly below.
                  </p>
                </div>
              ) : (
                activeConversation.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      "rounded-xl border p-3",
                      msg.role === "user"
                        ? "ml-6 border-cyan-400/30 bg-cyan-400/10 text-slate-100"
                        : "mr-4 border-teal-400/25 bg-[#0B1728] text-slate-200",
                    )}
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-[10px] text-slate-400">
                      <span className="font-mono uppercase">
                        {msg.role === "user" ? "Researcher" : "BioScope Assistant"}
                      </span>
                      {msg.role === "assistant" ? (
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopyMessage(msg.id, msg.content)
                          }
                          className="inline-flex items-center gap-1 text-slate-300 hover:text-cyan-200"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="size-3 text-teal-300" aria-hidden="true" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="size-3" aria-hidden="true" />
                              Copy
                            </>
                          )}
                        </button>
                      ) : null}
                    </div>
                    {renderFormattedContent(msg.content)}
                  </div>
                ))
              )}

              {directToolOutput ? (
                <div className="rounded-xl border border-teal-400/30 bg-[#081224] p-3">
                  <p className="mb-1.5 font-mono text-[10px] font-semibold text-teal-300 uppercase">
                    Live MCP Tool Output ({selectedTool})
                  </p>
                  <pre className="max-h-52 overflow-auto rounded-lg bg-[#060D1B] p-2.5 font-mono text-[11px] text-cyan-100">
                    <code>{directToolOutput}</code>
                  </pre>
                </div>
              ) : null}
            </div>

            {statusNotice ? (
              <div
                role="status"
                className="rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200"
              >
                {statusNotice}
              </div>
            ) : null}

            {/* Direct Read-Only MCP Tool Runner (works with or without GEMINI_API_KEY) */}
            <div className="space-y-2 rounded-xl border border-teal-400/20 bg-[#081224] p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-semibold text-teal-200">
                  <Wrench className="size-3.5" aria-hidden="true" />
                  Direct Read-Only MCP Tool Runner
                </span>
                <span className="font-mono text-[10px] text-slate-400">
                  Client → InMemoryTransport → McpServer
                </span>
              </div>
              <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                <select
                  aria-label="Select read-only MCP tool"
                  value={selectedTool}
                  onChange={(e) => setSelectedTool(e.target.value as McpToolName)}
                  className="h-9 rounded-lg border border-cyan-400/20 bg-[#060D1B] px-2.5 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
                >
                  {BIOSCOPE_MCP_TOOLS.map((t) => (
                    <option key={t.name} value={t.name}>
                      {t.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={toolQueryArg}
                  onChange={(e) => setToolQueryArg(e.target.value)}
                  placeholder="Optional query / metric / organ..."
                  className="h-9 rounded-lg border border-cyan-400/20 bg-[#060D1B] px-2.5 text-xs text-slate-100 placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={sending}
                  onClick={() => void handleRunDirectTool()}
                >
                  <Terminal className="size-3.5" aria-hidden="true" />
                  Run MCP Tool
                </Button>
              </div>
            </div>

            {/* Bottom Multiline Chat Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submitPrompt(draft);
              }}
              className="space-y-2"
            >
              <label htmlFor="ai-prompt-input" className="sr-only">
                Ask the BioScope Research Assistant
              </label>
              <textarea
                id="ai-prompt-input"
                rows={3}
                maxLength={CHAR_LIMIT}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                    e.preventDefault();
                    void submitPrompt(draft);
                  }
                }}
                placeholder="Ask about your authorised Nipah research projects, aggregate statistics, saved publications, evaluation metrics, or normal anatomy... (Ctrl+Enter to send)"
                className="w-full resize-none rounded-xl border border-cyan-400/20 bg-[#060D1B] p-3 text-xs text-slate-100 placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-slate-400">
                  {draft.length} / {CHAR_LIMIT} characters · Ctrl+Enter to send
                </span>
                <div className="flex items-center gap-2">
                  {sending ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => abortRef.current?.abort()}
                    >
                      <Square className="size-3" aria-hidden="true" />
                      Stop
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={!activeConversation?.messages.some((m) => m.role === "user")}
                      onClick={handleRetryLast}
                    >
                      <RefreshCw className="size-3" aria-hidden="true" />
                      Retry
                    </Button>
                  )}
                  <Button
                    type="submit"
                    size="sm"
                    disabled={sending || !draft.trim()}
                  >
                    <Send className="size-3.5" aria-hidden="true" />
                    Send
                  </Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* RIGHT PANEL — Retrieved Sources & Expandable MCP Activity */}
        <Card className="border-cyan-400/20 bg-[#0B1728]/95">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Terminal className="size-4 text-cyan-300" aria-hidden="true" />
              MCP Activity &amp; Sources
            </CardTitle>
            <CardDescription className="text-xs">
              Expandable audit trail of protocol calls and grounded workspace
              citations.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            {/* MCP Activity */}
            <div className="space-y-2">
              <p className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                MCP Tool Executions ({liveActivity.length})
              </p>
              {liveActivity.length === 0 ? (
                <p className="rounded-lg border border-slate-800 bg-[#060D1B] p-3 text-slate-400">
                  Run a prompt or MCP tool to inspect live protocol activity.
                </p>
              ) : (
                liveActivity.map((entry, idx) => {
                  const isOpen = expandedActivityIdx === idx;
                  return (
                    <div
                      key={`${entry.toolName}-${idx}`}
                      className="rounded-xl border border-cyan-400/20 bg-[#060D1B] p-2.5"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedActivityIdx(isOpen ? null : idx)
                        }
                        className="flex w-full items-center justify-between gap-2 text-left"
                      >
                        <span className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-cyan-200">
                          {isOpen ? (
                            <ChevronDown className="size-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronRight className="size-3.5" aria-hidden="true" />
                          )}
                          {entry.toolName}
                        </span>
                        <Badge
                          variant={
                            entry.status === "completed" ? "teal" : "amber"
                          }
                          className="text-[9px]"
                        >
                          {entry.status}
                        </Badge>
                      </button>

                      {isOpen ? (
                        <div className="mt-2 space-y-1 border-t border-slate-800 pt-2 text-[11px] text-slate-300">
                          <p>Records returned: {entry.recordCount}</p>
                          <p>Started: {entry.startedAt}</p>
                          <p>Completed: {entry.completedAt}</p>
                          <p className="text-slate-400">
                            Summary: {entry.sanitizedSummary}
                          </p>
                        </div>
                      ) : null}
                    </div>
                  );
                })
              )}
            </div>

            {/* Grounded Sources */}
            <div className="space-y-2">
              <p className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                Retrieved Sources ({liveSources.length})
              </p>
              {liveSources.length === 0 ? (
                <p className="rounded-lg border border-slate-800 bg-[#060D1B] p-3 text-slate-400">
                  No sources retrieved yet.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {liveSources.map((src, i) => (
                    <div
                      key={`${src.title}-${i}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#060D1B] px-2.5 py-2"
                    >
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 truncate font-medium text-slate-200">
                          <FileText
                            className="size-3 shrink-0 text-teal-300"
                            aria-hidden="true"
                          />
                          <span className="truncate">{src.title}</span>
                        </p>
                        <p className="text-[10px] text-slate-400 uppercase">
                          {src.sourceType}
                        </p>
                      </div>
                      {src.url ? (
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open source ${src.title}`}
                          className="text-cyan-300 hover:text-cyan-200"
                        >
                          <ExternalLink className="size-3.5" aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
