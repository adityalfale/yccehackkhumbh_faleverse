# BioScope Supabase Setup & Migration Guide

This directory contains version-controlled PostgreSQL migrations for BioScope. **Do not** run automated migrations against the remote database without reviewing them first.

## 1. Apply the Schema Migrations (In Order)

1. Open your Supabase project dashboard (`https://supabase.com/dashboard`).
2. Navigate to **SQL Editor** -> **New query**.
3. Run `supabase/migrations/202612180001_initial_bioscope_schema.sql` first.
4. Run `supabase/migrations/202612180002_phase5_research_evidence.sql` second.
5. Verify in **Table Editor** that all 12 tables exist with **RLS enabled**:
   - Phase 3: `public.profiles`, `public.projects`, `public.project_members`, `public.research_reports`, `public.activity_logs`, `public.user_preferences`
   - Phase 5: `public.publications`, `public.dataset_metadata`, `public.research_notes`, `public.aggregate_surveillance`, `public.report_metrics`, `public.bookmarks`

## 2. Configure Supabase Authentication URLs

In **Authentication** -> **URL Configuration**:

- **Site URL**: `https://yccehackkhumbhfaleverse.vercel.app`
- **Additional Redirect URLs**:
  - `https://yccehackkhumbhfaleverse.vercel.app/auth/callback`
  - `https://yccehackkhumbhfaleverse.vercel.app/reset-password`
  - `http://localhost:3000/auth/callback`
  - `http://localhost:3000/reset-password`
  - `http://localhost:3001/auth/callback`
  - `http://localhost:3001/reset-password`

In **Authentication** -> **Providers** -> **Email**:
- Enable **Email** provider.
- Enable **Confirm email** so registration requires email verification before session activation.

## 3. Configure Environment Variables (Vercel & Local)

Set these public environment variables in Vercel Project Settings and your local `.env.local` (never commit `.env.local`):

```env
NEXT_PUBLIC_APP_URL=https://yccehackkhumbhfaleverse.vercel.app
NEXT_PUBLIC_SUPABASE_URL=https://imqiultkkvukpzqgeefl.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<your-supabase-publishable-key>
```

For local development, set `NEXT_PUBLIC_APP_URL=http://localhost:3000`. A `SUPABASE_SERVICE_ROLE_KEY` is **not** required for standard application functionality.

## 4. Promote the First Administrator (Manual SQL Only)

Self-registration strictly restricts users to `researcher` or `public_health_analyst` at both the application layer and the `handle_new_user()` database trigger. To promote an existing verified user to `administrator`, run this query in the Supabase SQL Editor:

```sql
update public.profiles
set role = 'administrator'
where email = 'admin@example.com';
```

Once one active `administrator` exists, that user can manage roles for other authorized users from `/dashboard`.

## 5. Enable Supabase Realtime for Workspace Updates

The dashboard and workspace subscribe to PostgreSQL changes on `public.projects` and `public.research_reports`. Ensure both tables are included in the `supabase_realtime` publication (either via **Database -> Publications -> supabase_realtime** in the Supabase Dashboard, or via SQL Editor):

```sql
alter publication supabase_realtime add table public.projects, public.research_reports;
```

Row Level Security still governs which authorized records are broadcast to subscribed authenticated clients.
