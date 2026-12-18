-- BioScope Phase 5: Nipah Research Evidence, Surveillance, Notes, Evaluation Metrics & Bookmarks
-- Target: PostgreSQL 15+ (Supabase Auth)
-- Depends on: 202612180001_initial_bioscope_schema.sql
-- Note: Preserves existing profiles, projects, project_members, research_reports, activity_logs, and user_preferences.

-- ---------------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------------

create table if not exists public.publications (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  title text not null check (char_length(btrim(title)) between 2 and 240),
  source_org text not null check (char_length(btrim(source_org)) between 2 and 160),
  publication_date text not null default 'Unavailable' check (char_length(publication_date) <= 40),
  source_url text not null check (source_url ~ '^https?://'),
  summary text not null default '' check (char_length(summary) <= 4000),
  category text not null default 'published_literature'
    check (category in (
      'overview',
      'surveillance',
      'transmission',
      'prevention',
      'clinical_guidance',
      'published_literature'
    )),
  last_reviewed_date text not null default 'Unavailable' check (char_length(last_reviewed_date) <= 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_publications_owner_id on public.publications (owner_id);
create index if not exists idx_publications_project_id on public.publications (project_id);
create index if not exists idx_publications_category on public.publications (category);

create table if not exists public.dataset_metadata (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  dataset_name text not null check (char_length(btrim(dataset_name)) between 2 and 200),
  publishing_org text not null check (char_length(btrim(publishing_org)) between 2 and 160),
  category text not null
    check (category in (
      'published_literature',
      'aggregate_surveillance',
      'educational_anatomy',
      'evaluation_summary',
      'historical_public_health'
    )),
  description text not null default '' check (char_length(description) <= 4000),
  publication_date text not null default 'Unavailable' check (char_length(publication_date) <= 40),
  version text not null default 'Unavailable' check (char_length(version) <= 60),
  citation text not null default '' check (char_length(citation) <= 1000),
  licence text not null default 'Unavailable' check (char_length(licence) <= 160),
  source_reference text not null check (char_length(btrim(source_reference)) between 2 and 400),
  verification_status text not null default 'available_reference'
    check (verification_status in (
      'available_reference',
      'imported_aggregate_report',
      'verified_source',
      'missing_information'
    )),
  last_updated_date text not null default 'Unavailable' check (char_length(last_updated_date) <= 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_dataset_metadata_owner_id on public.dataset_metadata (owner_id);
create index if not exists idx_dataset_metadata_project_id on public.dataset_metadata (project_id);
create index if not exists idx_dataset_metadata_category on public.dataset_metadata (category);

create table if not exists public.research_notes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 2 and 200),
  content text not null default '' check (char_length(content) <= 10000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_research_notes_project_id on public.research_notes (project_id);
create index if not exists idx_research_notes_author_id on public.research_notes (author_id);

-- Aggregate, non-patient, non-sequence surveillance counts only.
-- Missing counts must remain NULL rather than being coerced to 0.
create table if not exists public.aggregate_surveillance (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  reporting_period text not null check (char_length(btrim(reporting_period)) between 4 and 40),
  country text not null check (char_length(btrim(country)) between 2 and 100),
  state_or_region text not null check (char_length(btrim(state_or_region)) between 2 and 120),
  published_case_count integer check (published_case_count is null or published_case_count >= 0),
  published_recovery_count integer check (published_recovery_count is null or published_recovery_count >= 0),
  published_death_count integer check (published_death_count is null or published_death_count >= 0),
  source_reference text not null check (char_length(btrim(source_reference)) between 2 and 400),
  import_batch_id text not null default '' check (char_length(import_batch_id) <= 80),
  created_at timestamptz not null default now(),
  unique (project_id, reporting_period, country, state_or_region, source_reference)
);

create index if not exists idx_aggregate_surveillance_project_id on public.aggregate_surveillance (project_id);
create index if not exists idx_aggregate_surveillance_owner_id on public.aggregate_surveillance (owner_id);
create index if not exists idx_aggregate_surveillance_period on public.aggregate_surveillance (reporting_period);

create table if not exists public.report_metrics (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects (id) on delete set null,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  report_title text not null check (char_length(btrim(report_title)) between 2 and 200),
  auroc numeric(5,4) check (auroc is null or (auroc >= 0 and auroc <= 1)),
  recall numeric(5,4) check (recall is null or (recall >= 0 and recall <= 1)),
  precision_score numeric(5,4) check (precision_score is null or (precision_score >= 0 and precision_score <= 1)),
  f1_score numeric(5,4) check (f1_score is null or (f1_score >= 0 and f1_score <= 1)),
  reported_baseline text not null default 'Unavailable' check (char_length(reported_baseline) <= 200),
  evaluation_period text not null default 'Unavailable' check (char_length(evaluation_period) <= 100),
  sample_count integer check (sample_count is null or sample_count >= 0),
  publication_source text not null check (char_length(btrim(publication_source)) between 2 and 300),
  limitations text not null default '' check (char_length(limitations) <= 2000),
  verification_status text not null default 'published_result'
    check (verification_status in ('published_result', 'unavailable_evaluation')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_report_metrics_owner_id on public.report_metrics (owner_id);
create index if not exists idx_report_metrics_project_id on public.report_metrics (project_id);

create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  resource_type text not null check (resource_type in ('publication', 'dataset')),
  resource_key text not null check (char_length(btrim(resource_key)) between 1 and 160),
  title text not null check (char_length(btrim(title)) between 2 and 240),
  source_org text not null default '' check (char_length(source_org) <= 160),
  source_url text not null default '' check (source_url = '' or source_url ~ '^https?://'),
  created_at timestamptz not null default now(),
  unique (user_id, resource_type, resource_key)
);

create index if not exists idx_bookmarks_user_id on public.bookmarks (user_id);

-- ---------------------------------------------------------------------------
-- 2. Triggers
-- ---------------------------------------------------------------------------

drop trigger if exists trg_publications_updated_at on public.publications;
create trigger trg_publications_updated_at
  before update on public.publications
  for each row execute function public.set_updated_at();

drop trigger if exists trg_dataset_metadata_updated_at on public.dataset_metadata;
create trigger trg_dataset_metadata_updated_at
  before update on public.dataset_metadata
  for each row execute function public.set_updated_at();

drop trigger if exists trg_research_notes_updated_at on public.research_notes;
create trigger trg_research_notes_updated_at
  before update on public.research_notes
  for each row execute function public.set_updated_at();

drop trigger if exists trg_report_metrics_updated_at on public.report_metrics;
create trigger trg_report_metrics_updated_at
  before update on public.report_metrics
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 3. Row Level Security (RLS)
-- ---------------------------------------------------------------------------

alter table public.publications enable row level security;
alter table public.dataset_metadata enable row level security;
alter table public.research_notes enable row level security;
alter table public.aggregate_surveillance enable row level security;
alter table public.report_metrics enable row level security;
alter table public.bookmarks enable row level security;

-- publications
drop policy if exists "publications_select_authorized" on public.publications;
create policy "publications_select_authorized"
  on public.publications
  for select
  to authenticated
  using (
    owner_id = auth.uid()
    or (
      project_id is not null
      and (
        public.is_project_owner(project_id, auth.uid())
        or public.is_project_member(project_id, auth.uid())
      )
    )
    or public.is_admin()
  );

drop policy if exists "publications_insert_authorized" on public.publications;
create policy "publications_insert_authorized"
  on public.publications
  for insert
  to authenticated
  with check (
    owner_id = auth.uid()
    and public.current_user_role() in ('researcher', 'administrator')
    and (
      project_id is null
      or public.is_project_owner(project_id, auth.uid())
      or public.is_project_editor(project_id, auth.uid())
    )
  );

drop policy if exists "publications_update_authorized" on public.publications;
create policy "publications_update_authorized"
  on public.publications
  for update
  to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());

drop policy if exists "publications_delete_authorized" on public.publications;
create policy "publications_delete_authorized"
  on public.publications
  for delete
  to authenticated
  using (owner_id = auth.uid() or public.is_admin());

-- dataset_metadata
drop policy if exists "dataset_metadata_select_authorized" on public.dataset_metadata;
create policy "dataset_metadata_select_authorized"
  on public.dataset_metadata
  for select
  to authenticated
  using (
    owner_id = auth.uid()
    or (
      project_id is not null
      and (
        public.is_project_owner(project_id, auth.uid())
        or public.is_project_member(project_id, auth.uid())
      )
    )
    or public.is_admin()
  );

drop policy if exists "dataset_metadata_insert_authorized" on public.dataset_metadata;
create policy "dataset_metadata_insert_authorized"
  on public.dataset_metadata
  for insert
  to authenticated
  with check (
    owner_id = auth.uid()
    and public.current_user_role() in ('researcher', 'administrator')
  );

drop policy if exists "dataset_metadata_update_authorized" on public.dataset_metadata;
create policy "dataset_metadata_update_authorized"
  on public.dataset_metadata
  for update
  to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());

drop policy if exists "dataset_metadata_delete_authorized" on public.dataset_metadata;
create policy "dataset_metadata_delete_authorized"
  on public.dataset_metadata
  for delete
  to authenticated
  using (owner_id = auth.uid() or public.is_admin());

-- research_notes
drop policy if exists "research_notes_select_authorized" on public.research_notes;
create policy "research_notes_select_authorized"
  on public.research_notes
  for select
  to authenticated
  using (
    author_id = auth.uid()
    or public.is_project_owner(project_id, auth.uid())
    or public.is_project_member(project_id, auth.uid())
    or public.is_admin()
  );

drop policy if exists "research_notes_insert_authorized" on public.research_notes;
create policy "research_notes_insert_authorized"
  on public.research_notes
  for insert
  to authenticated
  with check (
    author_id = auth.uid()
    and public.current_user_role() in ('researcher', 'administrator')
    and (
      public.is_project_owner(project_id, auth.uid())
      or public.is_project_editor(project_id, auth.uid())
    )
  );

drop policy if exists "research_notes_update_authorized" on public.research_notes;
create policy "research_notes_update_authorized"
  on public.research_notes
  for update
  to authenticated
  using (
    (author_id = auth.uid() or public.is_project_owner(project_id, auth.uid()))
    and public.current_user_role() in ('researcher', 'administrator')
  )
  with check (
    (author_id = auth.uid() or public.is_project_owner(project_id, auth.uid()))
    and public.current_user_role() in ('researcher', 'administrator')
  );

drop policy if exists "research_notes_delete_authorized" on public.research_notes;
create policy "research_notes_delete_authorized"
  on public.research_notes
  for delete
  to authenticated
  using (
    author_id = auth.uid()
    or public.is_project_owner(project_id, auth.uid())
    or public.is_admin()
  );

-- aggregate_surveillance
drop policy if exists "aggregate_surveillance_select_authorized" on public.aggregate_surveillance;
create policy "aggregate_surveillance_select_authorized"
  on public.aggregate_surveillance
  for select
  to authenticated
  using (
    owner_id = auth.uid()
    or public.is_project_owner(project_id, auth.uid())
    or public.is_project_member(project_id, auth.uid())
    or public.current_user_role() = 'public_health_analyst'
    or public.is_admin()
  );

drop policy if exists "aggregate_surveillance_insert_authorized" on public.aggregate_surveillance;
create policy "aggregate_surveillance_insert_authorized"
  on public.aggregate_surveillance
  for insert
  to authenticated
  with check (
    owner_id = auth.uid()
    and public.current_user_role() in ('researcher', 'administrator')
    and (
      public.is_project_owner(project_id, auth.uid())
      or public.is_project_editor(project_id, auth.uid())
    )
  );

drop policy if exists "aggregate_surveillance_delete_authorized" on public.aggregate_surveillance;
create policy "aggregate_surveillance_delete_authorized"
  on public.aggregate_surveillance
  for delete
  to authenticated
  using (
    owner_id = auth.uid()
    or public.is_project_owner(project_id, auth.uid())
    or public.is_admin()
  );

-- report_metrics
drop policy if exists "report_metrics_select_authorized" on public.report_metrics;
create policy "report_metrics_select_authorized"
  on public.report_metrics
  for select
  to authenticated
  using (
    owner_id = auth.uid()
    or (
      project_id is not null
      and (
        public.is_project_owner(project_id, auth.uid())
        or public.is_project_member(project_id, auth.uid())
      )
    )
    or public.current_user_role() = 'public_health_analyst'
    or public.is_admin()
  );

drop policy if exists "report_metrics_insert_authorized" on public.report_metrics;
create policy "report_metrics_insert_authorized"
  on public.report_metrics
  for insert
  to authenticated
  with check (
    owner_id = auth.uid()
    and public.current_user_role() in ('researcher', 'administrator')
  );

drop policy if exists "report_metrics_update_authorized" on public.report_metrics;
create policy "report_metrics_update_authorized"
  on public.report_metrics
  for update
  to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());

drop policy if exists "report_metrics_delete_authorized" on public.report_metrics;
create policy "report_metrics_delete_authorized"
  on public.report_metrics
  for delete
  to authenticated
  using (owner_id = auth.uid() or public.is_admin());

-- bookmarks
drop policy if exists "bookmarks_select_own" on public.bookmarks;
create policy "bookmarks_select_own"
  on public.bookmarks
  for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "bookmarks_insert_own" on public.bookmarks;
create policy "bookmarks_insert_own"
  on public.bookmarks
  for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "bookmarks_delete_own" on public.bookmarks;
create policy "bookmarks_delete_own"
  on public.bookmarks
  for delete
  to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- 4. Least-Privilege Grants
-- ---------------------------------------------------------------------------

grant select, insert, update, delete on public.publications to authenticated;
grant select, insert, update, delete on public.dataset_metadata to authenticated;
grant select, insert, update, delete on public.research_notes to authenticated;
grant select, insert, delete on public.aggregate_surveillance to authenticated;
grant select, insert, update, delete on public.report_metrics to authenticated;
grant select, insert, delete on public.bookmarks to authenticated;
