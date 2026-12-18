# BioScope System Architecture

## Stack Summary

- **Frontend / SSR**: Next.js 16.5.3 (App Router, Turbopack, `cacheComponents: true`), React 19.3.1, TypeScript (`strict: true`), Tailwind CSS v4, shadcn/ui, Framer Motion, Recharts, Lucide React
- **3D & Optional VR**: `three@0.187.0`, `@react-three/fiber`, `@react-three/drei`, `qrcode.react`, plus standalone `vr-viewer/` (Vite + Three.js `StereoCamera`)
- **Backend & Database**: Supabase Auth + PostgreSQL with Row Level Security (RLS) + Supabase Realtime (`src/hooks/use-bioscope-realtime.ts`)
- **AI / MCP**: `@modelcontextprotocol/sdk@1.32.3` (`McpServer` + `Client` + `InMemoryTransport`), `@google/genai@3.11.1`, Zod v4

## Security & Isolation Boundaries

1. **Role-Based Access Control (`src/lib/auth/rbac.ts`, `src/lib/supabase/proxy.ts`)**:
   - Protected routes redirect unauthenticated requests in `src/proxy.ts`.
   - Server actions validate active Supabase session + role (`researcher`, `public_health_analyst`, `administrator`) server-side and rely on PostgreSQL RLS policies.
   - Public routes: `/`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/auth/callback`, `/api/health`, `/vr`, and static public assets under `public/`.
2. **Hackathon Demo Mode (`src/lib/demo/session.ts`, `src/lib/demo/storage.ts`)**:
   - Uses an HttpOnly `bioscope_demo_session` cookie containing a random `demo-<uuid>`.
   - Demo data lives strictly in browser `localStorage` keyed by session ID and never reads from Supabase user tables or grants `administrator` role.
3. **Scientific Safety Guardrails**:
   - Rejects patient-identifiable columns and genomic/mutation sequence columns during CSV import.
   - Prevents spreadsheet formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`) in CSV downloads.
   - Keeps `/assistant` tools strictly read-only, treats user documents as untrusted data blocks, and refuses medical diagnosis or outbreak forecasting.

## Application Routes

| Route | Purpose | Access |
| --- | --- | --- |
| `/` | Public scientific landing page | Public |
| `/login`, `/register`, `/forgot-password`, `/reset-password` | Auth & Demo Mode entry | Auth flow |
| `/dashboard` | Live metrics overview & quick actions | Protected / Demo |
| `/workspace`, `/projects/[id]` | 6-tab Nipah research workspaces | Protected / Demo |
| `/knowledge` | Curated WHO/CDC/NCDC/ICMR Nipah hub | Protected / Demo |
| `/datasets` | Non-sequence dataset metadata catalog | Protected / Demo |
| `/surveillance` | Aggregate historical surveillance charts | Protected / Demo |
| `/visualization` | Interactive NIH HuBMAP 3D anatomy explorer | Protected / Demo |
| `/evaluation` | Imported published benchmark comparison | Protected / Demo |
| `/assistant` | MCP-powered research assistant (11 tools) | Protected / Demo |
| `/reports` | Report authoring, drafts, archive, `EVAL_REPORT.md` | Protected / Demo |
| `/history`, `/profile`, `/settings` | Activity timeline, profile, demo/UI prefs | Protected / Demo |
| `/vr` | Unauthenticated stereo companion fallback | Public |
