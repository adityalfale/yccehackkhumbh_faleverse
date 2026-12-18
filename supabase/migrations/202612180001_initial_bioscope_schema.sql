-- BioScope Phase 3: Core Schema, RBAC Helpers, Triggers, and Row Level Security
-- Target: PostgreSQL 15+ (Supabase Auth)
-- Note: Do not store passwords in application tables; identities live in auth.users.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '' check (char_length(full_name) <= 120),
  organization text not null default '' check (char_length(organization) <= 160),
  role text not null default 'researcher'
    check (role in ('researcher', 'public_health_analyst', 'administrator')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_role on public.profiles (role);
create index if not exists idx_profiles_email on public.profiles (email);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 2 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description text not null default '' check (char_length(description) <= 2000),
  research_domain text not null default 'general_anatomy'
    check (research_domain in (
      'general_anatomy',
      'epidemiology_aggregate',
      'educational_imaging',
      'public_health_summary'
    )),
  status text not null default 'active'
    check (status in ('draft', 'active', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_projects_owner_id on public.projects (owner_id);
create index if not exists idx_projects_status on public.projects (status);

create table if not exists public.project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  member_role text not null default 'viewer'
    check (member_role in ('owner', 'editor', 'viewer')),
  invited_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (project_id, user_id)
);

create index if not exists idx_project_members_project_id on public.project_members (project_id);
create index if not exists idx_project_members_user_id on public.project_members (user_id);

create table if not exists public.research_reports (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 2 and 200),
  summary text not null default '' check (char_length(summary) <= 4000),
  report_type text not null default 'aggregate_summary'
    check (report_type in (
      'aggregate_summary',
      'educational_anatomy',
      'public_health_brief'
    )),
  visibility text not null default 'private'
    check (visibility in ('private', 'project', 'authorized_analysts')),
  is_exportable boolean not null default false,
  aggregate_metadata jsonb not null default '{}'::jsonb
    check (jsonb_typeof(aggregate_metadata) = 'object'),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_research_reports_project_id on public.research_reports (project_id);
create index if not exists idx_research_reports_author_id on public.research_reports (author_id);
create index if not exists idx_research_reports_visibility on public.research_reports (visibility);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null check (char_length(btrim(action)) between 2 and 100),
  resource_type text not null check (char_length(btrim(resource_type)) between 2 and 60),
  resource_id uuid,
  metadata jsonb not null default '{}'::jsonb
    check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now()
);

create index if not exists idx_activity_logs_actor_id on public.activity_logs (actor_id);
create index if not exists idx_activity_logs_created_at on public.activity_logs (created_at desc);
create index if not exists idx_activity_logs_resource on public.activity_logs (resource_type, resource_id);

create table if not exists public.user_preferences (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  theme text not null default 'dark' check (theme in ('dark', 'system')),
  reduced_motion boolean not null default false,
  stereo_view_enabled boolean not null default false,
  default_export_format text not null default 'json' check (default_export_format in ('json', 'csv')),
  email_notifications boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 2. Timestamp & Security Helper Functions
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select p.role
  from public.profiles p
  where p.id = auth.uid()
    and p.is_active = true
  limit 1;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() = 'administrator', false);
$$;

create or replace function public.is_project_owner(p_project_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.projects pr
    where pr.id = p_project_id
      and pr.owner_id = p_user_id
  );
$$;

create or replace function public.is_project_member(p_project_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.project_members pm
    where pm.project_id = p_project_id
      and pm.user_id = p_user_id
  );
$$;

create or replace function public.is_project_editor(p_project_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.project_members pm
    where pm.project_id = p_project_id
      and pm.user_id = p_user_id
      and pm.member_role in ('owner', 'editor')
  );
$$;

create or replace function public.record_activity(
  p_action text,
  p_resource_type text,
  p_resource_id uuid default null,
  p_metadata jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_log_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required to record activity'
      using errcode = '42501';
  end if;

  insert into public.activity_logs (actor_id, action, resource_type, resource_id, metadata)
  values (
    auth.uid(),
    p_action,
    p_resource_type,
    p_resource_id,
    coalesce(p_metadata, '{}'::jsonb)
  )
  returning id into v_log_id;

  return v_log_id;
end;
$$;

-- Prevent self-elevation to administrator or deactivation bypass by non-administrators.
create or replace function public.prevent_non_admin_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_active_admin_count integer;
begin
  if new.role is distinct from old.role or new.is_active is distinct from old.is_active then
    -- Allow privileged SQL Console / migration execution where auth.uid() is null
    if auth.uid() is not null and not public.is_admin() then
      raise exception 'Only an active administrator may change user roles or account activation'
        using errcode = '42501';
    end if;

    if old.role = 'administrator' and (new.role <> 'administrator' or new.is_active = false) then
      select count(*)
      into v_active_admin_count
      from public.profiles
      where role = 'administrator'
        and is_active = true
        and id <> old.id;

      if v_active_admin_count = 0 then
        raise exception 'Cannot demote or deactivate the last active administrator'
          using errcode = '23514';
      end if;
    end if;
  end if;

  return new;
end;
$$;

-- Provision profile and user_preferences from auth.users without trusting administrator role claims.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_requested_role text;
  v_assigned_role text;
  v_full_name text;
  v_organization text;
begin
  v_requested_role := coalesce(new.raw_user_meta_data ->> 'requested_role', 'researcher');
  v_assigned_role := case
    when v_requested_role = 'public_health_analyst' then 'public_health_analyst'
    else 'researcher'
  end;

  v_full_name := left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120);
  v_organization := left(coalesce(new.raw_user_meta_data ->> 'organization', ''), 160);

  insert into public.profiles (id, email, full_name, organization, role)
  values (
    new.id,
    coalesce(new.email, ''),
    v_full_name,
    v_organization,
    v_assigned_role
  )
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  insert into public.activity_logs (actor_id, action, resource_type, resource_id, metadata)
  values (
    new.id,
    'auth.user_registered',
    'profiles',
    new.id,
    jsonb_build_object('assigned_role', v_assigned_role)
  );

  return new;
end;
$$;

create or replace function public.sync_profile_email()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles
    set email = coalesce(new.email, '')
    where id = new.id;
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. Triggers
-- ---------------------------------------------------------------------------

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_profiles_role_guard on public.profiles;
create trigger trg_profiles_role_guard
  before update on public.profiles
  for each row execute function public.prevent_non_admin_role_change();

drop trigger if exists trg_projects_updated_at on public.projects;
create trigger trg_projects_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

drop trigger if exists trg_research_reports_updated_at on public.research_reports;
create trigger trg_research_reports_updated_at
  before update on public.research_reports
  for each row execute function public.set_updated_at();

drop trigger if exists trg_user_preferences_updated_at on public.user_preferences;
create trigger trg_user_preferences_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

drop trigger if exists on_auth_user_email_updated on auth.users;
create trigger on_auth_user_email_updated
  after update of email on auth.users
  for each row execute function public.sync_profile_email();

-- ---------------------------------------------------------------------------
-- 4. Row Level Security (RLS)
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.research_reports enable row level security;
alter table public.activity_logs enable row level security;
alter table public.user_preferences enable row level security;

-- profiles
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- user_preferences
drop policy if exists "user_preferences_select_own" on public.user_preferences;
create policy "user_preferences_select_own"
  on public.user_preferences
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "user_preferences_insert_own" on public.user_preferences;
create policy "user_preferences_insert_own"
  on public.user_preferences
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "user_preferences_update_own" on public.user_preferences;
create policy "user_preferences_update_own"
  on public.user_preferences
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "user_preferences_delete_own" on public.user_preferences;
create policy "user_preferences_delete_own"
  on public.user_preferences
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- projects
drop policy if exists "projects_select_authorized" on public.projects;
create policy "projects_select_authorized"
  on public.projects
  for select
  to authenticated
  using (
    owner_id = auth.uid()
    or public.is_project_member(id, auth.uid())
    or public.is_admin()
  );

drop policy if exists "projects_insert_researcher_or_admin" on public.projects;
create policy "projects_insert_researcher_or_admin"
  on public.projects
  for insert
  to authenticated
  with check (
    owner_id = auth.uid()
    and public.current_user_role() in ('researcher', 'administrator')
  );

drop policy if exists "projects_update_owner_or_admin" on public.projects;
create policy "projects_update_owner_or_admin"
  on public.projects
  for update
  to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());

drop policy if exists "projects_delete_owner_or_admin" on public.projects;
create policy "projects_delete_owner_or_admin"
  on public.projects
  for delete
  to authenticated
  using (owner_id = auth.uid() or public.is_admin());

-- project_members
drop policy if exists "project_members_select_authorized" on public.project_members;
create policy "project_members_select_authorized"
  on public.project_members
  for select
  to authenticated
  using (
    user_id = auth.uid()
    or public.is_project_owner(project_id, auth.uid())
    or public.is_admin()
  );

drop policy if exists "project_members_insert_owner_or_admin" on public.project_members;
create policy "project_members_insert_owner_or_admin"
  on public.project_members
  for insert
  to authenticated
  with check (
    (
      public.is_project_owner(project_id, auth.uid())
      and public.current_user_role() in ('researcher', 'administrator')
    )
    or public.is_admin()
  );

drop policy if exists "project_members_update_owner_or_admin" on public.project_members;
create policy "project_members_update_owner_or_admin"
  on public.project_members
  for update
  to authenticated
  using (public.is_project_owner(project_id, auth.uid()) or public.is_admin())
  with check (public.is_project_owner(project_id, auth.uid()) or public.is_admin());

drop policy if exists "project_members_delete_owner_self_or_admin" on public.project_members;
create policy "project_members_delete_owner_self_or_admin"
  on public.project_members
  for delete
  to authenticated
  using (
    user_id = auth.uid()
    or public.is_project_owner(project_id, auth.uid())
    or public.is_admin()
  );

-- research_reports
drop policy if exists "research_reports_select_authorized" on public.research_reports;
create policy "research_reports_select_authorized"
  on public.research_reports
  for select
  to authenticated
  using (
    author_id = auth.uid()
    or public.is_project_owner(project_id, auth.uid())
    or public.is_project_member(project_id, auth.uid())
    or (
      visibility = 'authorized_analysts'
      and public.current_user_role() = 'public_health_analyst'
    )
    or public.is_admin()
  );

drop policy if exists "research_reports_insert_authorized" on public.research_reports;
create policy "research_reports_insert_authorized"
  on public.research_reports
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

drop policy if exists "research_reports_update_authorized" on public.research_reports;
create policy "research_reports_update_authorized"
  on public.research_reports
  for update
  to authenticated
  using (
    (
      (author_id = auth.uid() or public.is_project_owner(project_id, auth.uid()))
      and public.current_user_role() in ('researcher', 'administrator')
    )
    or public.is_admin()
  )
  with check (
    (
      (author_id = auth.uid() or public.is_project_owner(project_id, auth.uid()))
      and public.current_user_role() in ('researcher', 'administrator')
    )
    or public.is_admin()
  );

drop policy if exists "research_reports_delete_authorized" on public.research_reports;
create policy "research_reports_delete_authorized"
  on public.research_reports
  for delete
  to authenticated
  using (
    author_id = auth.uid()
    or public.is_project_owner(project_id, auth.uid())
    or public.is_admin()
  );

-- activity_logs (append-only for own actor, readable only by active administrators)
drop policy if exists "activity_logs_select_admin_only" on public.activity_logs;
create policy "activity_logs_select_admin_only"
  on public.activity_logs
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "activity_logs_insert_own_actor" on public.activity_logs;
create policy "activity_logs_insert_own_actor"
  on public.activity_logs
  for insert
  to authenticated
  with check (actor_id = auth.uid());

-- ---------------------------------------------------------------------------
-- 5. Least-Privilege Grants
-- ---------------------------------------------------------------------------

revoke all on all tables in schema public from anon;
revoke all on public.activity_logs from authenticated;
grant select, insert on public.activity_logs to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.projects to authenticated;
grant select, insert, update, delete on public.project_members to authenticated;
grant select, insert, update, delete on public.research_reports to authenticated;
grant select, insert, update, delete on public.user_preferences to authenticated;
grant execute on function public.current_user_role() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.record_activity(text, text, uuid, jsonb) to authenticated;
