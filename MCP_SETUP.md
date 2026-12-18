# BioScope MCP & AI Research Assistant Setup

BioScope integrates an internal, read-only **Model Context Protocol (MCP)** server and client using `@modelcontextprotocol/sdk` (`1.32.3`) over `InMemoryTransport`, paired optionally with `@google/genai` on the server.

## How MCP Communication Works

1. **Client & Server Pairing (`src/lib/mcp/client.ts` & `src/lib/mcp/server.ts`)**:
   `createBioScopeMcpClientSession` creates a paired `InMemoryTransport.createLinkedPair()` between an MCP `Client` and `McpServer` (`bioscope-research-mcp`), establishing a full JSON-RPC MCP session (`initialize`).
2. **Tool Discovery (`tools/list`)**:
   The orchestrator and direct tool runner query `client.listTools()` to enumerate the 11 read-only Zod-validated tools.
3. **Server-Side RBAC & Tool Execution (`tools/call`)**:
   - Every tool checks `authorizeMcpToolCall(snapshot.authContext, toolName)` against the server-verified Supabase `profile.role` or isolated Demo Mode session.
   - User identities supplied inside LLM prompts or tool arguments are **ignored**.
   - In **Demo Mode**, the MCP snapshot reads exclusively from the browser's isolated demo workspace sent in the request and **never queries Supabase**.
   - Output sizes are bounded (`MAX_TOOL_RESULTS = 25`), wrapped with untrusted-content disclaimers, and guarded by per-call timeouts (`5000ms` default).

## Implemented Read-Only MCP Tools (11)

1. `list_research_projects`
2. `get_project_details`
3. `search_publications`
4. `get_dashboard_statistics`
5. `list_dataset_metadata`
6. `get_research_report`
7. `summarize_report`
8. `explain_evaluation_metric`
9. `get_anatomy_information`
10. `get_research_history`
11. `prepare_report_summary`

## Configuring Optional Gemini Synthesis (`GEMINI_API_KEY`)

1. Obtain a Gemini API key from Google AI Studio (`https://aistudio.google.com/`).
2. Add the **server-only** variable to `.env.local` (never expose it with `NEXT_PUBLIC_` and never commit `.env.local`):

```dotenv
GEMINI_API_KEY=your_server_only_key_here
```

3. Restart `node node_modules/next/dist/bin/next dev -p 3001`.
4. When `GEMINI_API_KEY` is **unset**, `/assistant` displays an honest configuration banner (`AI service configuration required`), never generates fake responses, and keeps the **Direct Read-Only MCP Tool Runner** active so MCP tools remain testable independently.
5. Before sending authorised project/report context to the external Gemini API, users must explicitly check **Allow external Gemini synthesis**.
