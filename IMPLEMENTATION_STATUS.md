# BioScope Implementation Status

## Completed Modules

- **Foundation, Supabase Auth & RBAC**: Implemented (`work/gayatri`) with Researcher, Public Health Analyst, and Administrator permissions, protected proxy routing, and Demo Mode (`NEXT_PUBLIC_DEMO_MODE=true`).
- **Research Workspace (`/workspace`, `/projects/[id]`)**: Implemented with 6 tabs, drag-and-drop & paste aggregate CSV upload/validation, PII/sequence rejection, formula-safe CSV export, and real-time updates (`useBioScopeRealtime`).
- **Nipah Knowledge Hub (`/knowledge`) & Dataset Registry (`/datasets`)**: Implemented with verified WHO/CDC/NCDC/ICMR citations, bookmarks, metadata drawer, and save-to-project support.
- **Historical Surveillance (`/surveillance`) & Evaluation Dashboard (`/evaluation`)**: Implemented with Recharts visualisations, null-safe missing data handling, accessible tables, and extended evaluation fields.
- **Interactive 3D Human Anatomy Explorer (`/visualization`)**: Implemented using React Three Fiber / Three.js and 16 verified NIH HuBMAP CCF (CC BY 4.0) `.glb` files (`ASSET_LICENSES.md`), camera controls, cyan selection highlighting, opacity slider, and normal-anatomy guided tour.
- **Optional Mobile VR (`vr-viewer/`, `/vr`, `VrLaunchModal`)**: Implemented with standalone Vite + Three.js `StereoCamera` rendering, motion permission handling, touch fallback, and HTTPS-validated QR code generation.
- **MCP Research Assistant (`/assistant`, `/api/assistant`)**: Implemented with `@modelcontextprotocol/sdk` (`InMemoryTransport`), 11 read-only Zod tools, RBAC & demo isolation, expandable activity telemetry, and `@google/genai` integration.
- **Report Centre (`/reports`)**: Implemented with create/edit/draft/archive workflows, project/status filters, Print/PDF, CSV export, and downloadable 15-section `EVAL_REPORT.md`.

## Features Requiring External Configuration or Physical Devices

- **`GEMINI_API_KEY`**: Unset in local `.env.local`; natural-language Gemini synthesis displays an honest configuration prompt until supplied server-side, while direct read-only MCP tool execution works immediately.
- **`NEXT_PUBLIC_VR_URL`**: Unset until `vr-viewer/` is deployed via HTTPS on Vercel (`Root Directory: vr-viewer`). QR modal displays setup instructions until configured.
- **Supabase Migration #3 & Realtime Replication**: `202612180003_assistant_conversations.sql` and Realtime table publication checkboxes must be applied manually in Supabase.
- **Playwright Multi-Viewport E2E & Physical Irusu Headset**: Playwright is not installed locally; mobile headset stereo ergonomics require manual on-device testing over HTTPS.

## Explicitly Excluded Scope

Pathogen genomic sequence analysis, mutation ranking, immune escape modeling, host receptor optimisation, individual patient records, clinical treatment selection, and predictive outbreak spread modeling are intentionally omitted.
