# BioScope Database & Supabase Setup

All PostgreSQL migrations live in `supabase/migrations/` and **are not executed automatically** from local development scripts. Apply them manually inside your Supabase SQL Editor in filename order:

1. `supabase/migrations/202612180001_initial_bioscope_schema.sql`
   - Tables: `profiles`, `projects`, `project_members`, `research_reports`, `activity_logs`, `user_preferences`
   - Security: RLS policies, `is_project_owner` / `is_project_member` / `current_user_role` / `is_admin` helpers, and trigger blocking non-admin self-escalation.
2. `supabase/migrations/202612180002_phase5_research_evidence.sql`
   - Tables: `publications`, `dataset_metadata`, `research_notes`, `aggregate_surveillance`, `report_metrics`, `bookmarks`
   - Security: Owner/member/admin RLS policies across all six tables.
3. `supabase/migrations/202612180003_assistant_conversations.sql`
   - Tables: `assistant_conversations`, `assistant_messages` (owner-scoped RLS)
   - Extended columns on `public.report_metrics`: `evaluation_method`, `evaluation_date`, `training_period`, `source_citation`.

## Supabase Dashboard Checklist

1. **Authentication -> URL Configuration**:
   - Site URL: `http://localhost:3001` (or your deployed production origin)
   - Additional Redirect URLs: `http://localhost:3001/auth/callback`, `http://localhost:3001/reset-password`, and `https://yccehackkhumbhfaleverse.vercel.app/auth/callback`
2. **Database -> Replication (Supabase Realtime)**:
   - Enable Realtime publications (`supabase_realtime`) for:
     - `public.projects`
     - `public.research_reports`
     - `public.publications`
     - `public.aggregate_surveillance`
   - `useBioScopeRealtime` subscribes to all four tables and displays `Live sync` only when Supabase confirms `SUBSCRIBED`.
