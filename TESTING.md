# BioScope Testing & Verification Guide

## Automated Verification Commands

```powershell
# Lint, Next.js typegen + TypeScript strict check, and Vitest suite
npm run check

# Next.js production build
npm run build

# Standalone mobile VR viewer TypeScript check & Vite bundle
Set-Location vr-viewer; npm run build
```

## Test Coverage Summary (`src/__tests__/`)

- **Core & Auth**: `env.test.ts`, `health.test.ts`, `auth-validation.test.ts`, `auth-ui.test.tsx`, `protected-routes.test.ts`, `rbac.test.ts`, `supabase-missing-env.test.ts`
- **Workspace, Evidence & Realtime**: `projects.test.ts`, `workspace-analytics.test.ts`, `realtime-hook.test.tsx`, `dashboard-ui.test.tsx`, `demo-mode.test.tsx`, `phase5-evidence.test.tsx`, `phase5-routes-mcp.test.ts`, `phase8-reports-eval.test.tsx`
- **3D Anatomy & Optional VR**: `anatomy-explorer.test.tsx`, `vr-viewer.test.tsx`
- **MCP Client/Server & AI Assistant**: `mcp-assistant.test.tsx` (tests real `Client` <-> `InMemoryTransport` <-> `McpServer` `initialize`, `tools/list`, `tools/call`, RBAC denial, demo isolation, timeouts, missing `GEMINI_API_KEY`, and external consent gating)

## Verification Scope & Physical Device Status

- **Automated Browser E2E (Playwright)**: Playwright is not installed in the local workspace (`npx playwright` skipped); responsive checks rely on Tailwind responsive breakpoints, `overflow-x-hidden` shell guards, React Testing Library unit checks, and live local server probing.
- **Physical Headset Verification**: Physical smartphone testing inside an Irusu VR headset (lens alignment, hardware gyroscope drift, iOS/Android Safari fullscreen behavior over HTTPS) must be tested manually on a physical mobile device after deploying `vr-viewer/` to HTTPS.
