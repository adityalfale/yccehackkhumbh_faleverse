# BioScope — Nipah Research Intelligence & Educational Anatomy Platform

BioScope is a scientific research workspace built for Nipah virus public health evidence curation, historical aggregate surveillance visualisations, educational NIH HuBMAP 3D human anatomy exploration, optional smartphone stereoscopic VR (`vr-viewer/`), and read-only Model Context Protocol (MCP) research assistance.

## Key Modules

- **Research Workspace (`/workspace`, `/projects/[id]`)**: Project management, publications, aggregate CSV import (drag-and-drop & paste with schema validation and PII/sequence column blocking), research notes, reports, and activity history.
- **Nipah Knowledge Hub (`/knowledge`)**: Curated authoritative WHO, CDC, NCDC, and ICMR references with search, category filtering, bookmarks, and project saving.
- **Dataset Registry (`/datasets`)**: Non-sequence dataset metadata catalog with search, filtering, sorting, metadata detail drawer, citation copy, CSV export, and save-to-project.
- **Historical Surveillance (`/surveillance`)**: Recharts visualisations over verified aggregate historical counts with missing-value preservation (missing values remain `null`, never coerced to `0`), accessible tables, and formula-safe CSV export.
- **3D Anatomy Explorer (`/visualization`)**: Interactive Three.js / React Three Fiber viewer of NIH HuBMAP CCF 3D Reference Object Library (CC BY 4.0) `.glb` organs with search, system layers, organ selection highlighting, camera focus, opacity control, and normal-anatomy guided tour.
- **Optional Mobile VR (`vr-viewer/`, `/vr`)**: Standalone Vite + Three.js stereoscopic viewer with side-by-side `StereoCamera` rendering, WebXR check, `DeviceOrientationEvent` calibration, IPD slider, and QR launch modal (`NEXT_PUBLIC_VR_URL`).
- **Evaluation Dashboard (`/evaluation`)**: Displays explicitly imported published study metrics (AUROC, Recall, Precision, F1, baseline, method, limitations, sample count) separated from software verification tests.
- **AI Research Assistant (`/assistant`)**: Three-panel workspace powered by a real MCP `McpServer` + `Client` (`@modelcontextprotocol/sdk` over `InMemoryTransport`) exposing 11 read-only Zod tools, with optional server-only Gemini (`GEMINI_API_KEY`) synthesis.
- **Report Centre (`/reports`)**: Author, edit, save drafts, archive, search, filter, print/PDF, and export `EVAL_REPORT.md` and CSV reports.

## Documentation Index

- [`SETUP.md`](SETUP.md) — Local environment, `.env.local`, Demo Mode, and server startup
- [`ARCHITECTURE.md`](ARCHITECTURE.md) — Application architecture, security boundaries, and routes
- [`DATABASE_SETUP.md`](DATABASE_SETUP.md) — Supabase migrations, RLS policies, and Realtime instructions
- [`MCP_SETUP.md`](MCP_SETUP.md) — Real MCP protocol wiring, 11 tools, and `GEMINI_API_KEY` setup
- [`VR_SETUP.md`](VR_SETUP.md) — Standalone `vr-viewer/` Vercel deployment and QR pairing
- [`ASSET_LICENSES.md`](ASSET_LICENSES.md) — NIH HuBMAP CCF (CC BY 4.0) model inventory and modifications
- [`TESTING.md`](TESTING.md) — Automated verification suite and manual checks
- [`IMPLEMENTATION_STATUS.md`](IMPLEMENTATION_STATUS.md) — Completed features, external dependencies, and limitations
