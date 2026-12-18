# BioScope — Evaluation & Evidence Provenance Report (`EVAL_REPORT.md`)

## 1. Project Details

- **Project**: BioScope — Nipah Research Intelligence Platform
- **Repository**: `adityalfale/yccehackkhumbh_faleverse` (`work/gayatri`)
- **Primary Environment**: `http://localhost:3001`
- **Scope**: Organising published Nipah virus public health evidence, validating historical aggregate surveillance CSV imports, comparing imported evaluation summaries, and preparing educational human anatomy & read-only MCP integration points.
- **Explicit Exclusions**: No pathogen sequence analysis, no mutation ranking, no immune escape or host receptor targeting, no treatment selection, no outbreak spread prediction, and no storage of patient-identifiable records.

## 2. Evidence Sources

Authoritative public health references curated in `/knowledge` and `/datasets`:

1. **World Health Organization (WHO)** — *Nipah virus — Fact sheet* (`https://www.who.int/news-room/fact-sheets/detail/nipah-virus`)
2. **World Health Organization (WHO)** — *Nipah virus — Health topic overview* (`https://www.who.int/health-topics/nipah-virus`)
3. **World Health Organization (WHO)** — *Nipah virus disease — India (2023-DON490)* (`https://www.who.int/emergencies/disease-outbreak-news/item/2023-DON490`)
4. **U.S. CDC** — *About Nipah Virus* (`https://www.cdc.gov/nipah-virus/about/index.html`)
5. **U.S. CDC** — *Clinical Overview of Nipah Virus* (`https://www.cdc.gov/nipah-virus/hcp/clinical-overview/index.html`)
6. **National Centre for Disease Control (NCDC, MoHFW India)** — Zoonotic & IDSP Portal (`https://ncdc.mohfw.gov.in/`)
7. **Indian Council of Medical Research (ICMR / NIV Pune)** — Reference Portal (`https://niv.icmr.gov.in/`)

## 3. Reported Scientific Evaluation Metrics

- **BioScope Trained Model Metrics**: **Unavailable** — BioScope has **not** trained or benchmarked any predictive or diagnostic ML model.
- **Imported Published Aggregate Metrics**: Rendered dynamically on `/evaluation` only from records explicitly imported by authorised Researchers or Administrators into `public.report_metrics` (Supabase) or isolated Demo browser storage. Unsupplied AUROC, Recall, Precision, F1, baseline, or sample counts remain `null` and display as `Unavailable`.

## 4. Evaluation Period

- **Application Engineering & Verification Period**: December 18, 2026 (Phases 1–5).
- **Published Study Evaluation Periods**: Populated per imported study inside `/evaluation`; no hardcoded study periods are fabricated.

## 5. Data Provenance

- **Database Schema**: `supabase/migrations/202612180001_initial_bioscope_schema.sql` and `supabase/migrations/202612180002_phase5_research_evidence.sql`, governed by PostgreSQL Row Level Security (RLS).
- **Aggregate CSV Imports**: Validated via `validateAggregateSurveillanceCsv()` in `src/lib/workspace/csv-surveillance.ts`. Missing numeric values are preserved as `null` (never coerced to `0`), duplicates are flagged, and patient-identifiable or genetic-sequence columns are rejected before import.
- **Demo Mode Isolation**: `NEXT_PUBLIC_DEMO_MODE=true` stores demo projects, publications, notes, surveillance imports, evaluation records, and reports in browser `localStorage` keyed per random `demo-<uuid>` session without querying or exposing Supabase user tables.

## 6. Limitations & Missing Evidence

- External public health portals (NCDC, ICMR-NIV, WHO, CDC) are referenced by verified metadata and URLs rather than live automated API ingestion, and are explicitly labeled `Verified source` or `Available reference` (never mislabeled as integrated).
- Some agency web pages do not publish machine-readable revision dates or open-data licence strings at the summary URL level; those fields are explicitly marked `Unavailable`.
- `3D Anatomy Explorer` (`/visualization`) and `AI Research Assistant` (`/assistant`) are reserved upcoming modules; interface contracts are prepared without fabricated 3D scenes or simulated AI outputs.

## 7. Application Software Test Results

Verified locally via automated tooling (`npm run check` and `npm run build`):

- **Static Analysis & Types**: `npm run lint` (`eslint`) and `npm run typecheck` (`next typegen && tsc --noEmit`).
- **Automated Unit & Integration Suite**: `npm run test` (`vitest run`) covering environment helpers, auth validation, RBAC enforcement, protected route proxy gating, Demo Mode isolation, project CRUD actions, aggregate CSV validation (missing values, duplicates, blocked PII/sequence columns), surveillance aggregation consistency, MCP tool authorisation, and UI empty/error states.
- **Production Build**: `npm run build` (`next build`) compiling all App Router routes and `Proxy (Middleware)`.
