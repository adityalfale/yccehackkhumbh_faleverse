# BioScope — Evaluation & Evidence Provenance Report (`EVAL_REPORT.md`)

## 1. Project Details

- **Project**: BioScope — Nipah Research Intelligence Platform
- **Repository**: `adityalfale/yccehackkhumbh_faleverse` (`work/gayatri`)
- **Primary Environment**: `http://localhost:3001`
- **Optional Standalone VR Target**: `vr-viewer/` (deployable independently on Vercel via HTTPS)
- **Scope**: Organising published Nipah virus public health evidence, validating historical aggregate surveillance CSV imports, comparing imported evaluation summaries, exploring educational NIH HuBMAP 3D human anatomy (with optional smartphone stereo VR), and querying authorised workspace records via read-only Model Context Protocol (MCP) tools.
- **Explicit Exclusions**: No pathogen sequence analysis, no mutation ranking, no immune escape or host receptor targeting, no treatment selection, no outbreak spread prediction, and no storage of patient-identifiable records.

## 2. Evidence Sources

Authoritative public health and open-anatomy references curated in `/knowledge`, `/datasets`, and `/visualization`:

1. **World Health Organization (WHO)** — *Nipah virus — Fact sheet* (`https://www.who.int/news-room/fact-sheets/detail/nipah-virus`)
2. **World Health Organization (WHO)** — *Nipah virus — Health topic overview* (`https://www.who.int/health-topics/nipah-virus`)
3. **World Health Organization (WHO)** — *Nipah virus disease — India (2023-DON490)* (`https://www.who.int/emergencies/disease-outbreak-news/item/2023-DON490`)
4. **U.S. CDC** — *About Nipah Virus* (`https://www.cdc.gov/nipah-virus/about/index.html`)
5. **U.S. CDC** — *Clinical Overview of Nipah Virus* (`https://www.cdc.gov/nipah-virus/hcp/clinical-overview/index.html`)
6. **National Centre for Disease Control (NCDC, MoHFW India)** — Zoonotic & IDSP Portal (`https://ncdc.mohfw.gov.in/`)
7. **Indian Council of Medical Research (ICMR / NIV Pune)** — Reference Portal (`https://niv.icmr.gov.in/`)
8. **NIH HuBMAP Consortium** — *CCF 3D Reference Object Library* (CC BY 4.0, `https://humanatlas.io/`)

## 3. Reported Scientific Evaluation Metrics

- **BioScope Trained Model Metrics**: **Not available** — BioScope has **not** trained or benchmarked any predictive or diagnostic ML model.
- **Imported Published Aggregate Metrics**: Rendered dynamically on `/evaluation` only from records explicitly imported by authorised Researchers or Administrators into `public.report_metrics` (Supabase) or isolated Demo browser storage. Unsupplied AUROC, Recall, Precision, F1, baseline, or sample counts remain `null` and display as `Unavailable` / `Not available`.

## 4. Evaluation Period

- **Application Engineering & Verification Period**: December 18, 2026 (Phases 1–8).
- **Published Study Evaluation Periods**: Populated per imported study inside `/evaluation`; no hardcoded study periods are fabricated.

## 5. Data Provenance

- **Database Schema**: `supabase/migrations/202612180001_initial_bioscope_schema.sql`, `202612180002_phase5_research_evidence.sql`, and `202612180003_assistant_conversations.sql`, governed by PostgreSQL Row Level Security (RLS).
- **Aggregate CSV Imports**: Validated via `validateAggregateSurveillanceCsv()` in `src/lib/workspace/csv-surveillance.ts`. Missing numeric values remain `null` (never coerced to `0`), duplicates are flagged, patient-identifiable or genetic-sequence columns are rejected, and exported CSV cells are protected against spreadsheet formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`).
- **Demo Mode Isolation**: `NEXT_PUBLIC_DEMO_MODE=true` stores demo projects, publications, notes, surveillance imports, evaluation records, reports, and assistant conversations in browser `localStorage` keyed per random `demo-<uuid>` session without querying Supabase user tables.

## 6. Limitations & Missing Evidence

- External public health portals (NCDC, ICMR-NIV, WHO, CDC) are referenced by verified metadata and URLs rather than live automated API ingestion, and are explicitly labeled `Verified source` or `Available reference`.
- When `GEMINI_API_KEY` is omitted on the server, `/assistant` displays an honest configuration notice while keeping read-only MCP `tools/list` and `tools/call` functional via the Direct MCP Tool Runner.
- Physical smartphone VR ergonomics, lens calibration, and mobile gyroscope drift inside an Irusu headset require manual on-device testing over HTTPS.

## 7. Application Software Test Results

Verified locally via automated tooling (`npm run check` and `npm run build` on the main workspace, plus `npm run build` inside `vr-viewer/`):

- **Static Analysis & Types**: `npm run lint` (`eslint`) and `npm run typecheck` (`next typegen && tsc --noEmit`).
- **Automated Unit & Integration Suite**: `npm run test` (`vitest run`, 19 test files / 63 tests) covering env validation, auth/RBAC, Demo Mode isolation, CSV validation & formula-injection protection, surveillance analytics, NIH HuBMAP 3D assets & guided tour, VR URL & orientation helpers, real MCP `Client` <-> `McpServer` `InMemoryTransport` communication, report workflow (`EVAL_REPORT.md`), and UI states.
- **Production Builds**: `next build` (main Next.js 16 app) and `tsc --noEmit && vite build` (`vr-viewer/`).
