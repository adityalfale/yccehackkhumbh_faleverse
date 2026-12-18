-- BioScope Multi-File & Multi-Folder Upload Revision
-- Creates private uploaded_documents metadata table, private Supabase Storage bucket, and RLS policies.
-- Apply manually in Supabase SQL Editor; never commit storage contents or credentials.

create table if not exists public.uploaded_documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  batch_id text not null,
  file_name text not null check (char_length(file_name) between 1 and 260),
  relative_path text not null check (char_length(relative_path) between 1 and 500),
  folder_name text not null default '',
  format text not null check (format in ('json', 'csv', 'xlsx', 'pdf', 'txt', 'markdown')),
  mime_type text not null,
  file_size bigint not null check (file_size > 0 and file_size <= 26214400),
  sha256_hash text not null default '',
  validation_status text not null check (validation_status in ('valid', 'warning', 'invalid', 'unsupported')),
  validation_summary jsonb not null default '{}'::jsonb,
  upload_status text not null check (upload_status in ('pending', 'uploading', 'uploaded', 'failed', 'cancelled')),
  storage_bucket text not null default 'bioscope-research-uploads',
  storage_path text not null unique,
  preview_excerpt text not null default '',
  record_count integer,
  field_count integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_uploaded_documents_owner
  on public.uploaded_documents(owner_id, created_at desc);

create index if not exists idx_uploaded_documents_project
  on public.uploaded_documents(project_id, created_at desc);

create index if not exists idx_uploaded_documents_format_status
  on public.uploaded_documents(format, upload_status);

drop trigger if exists trg_uploaded_documents_updated_at on public.uploaded_documents;
create trigger trg_uploaded_documents_updated_at
  before update on public.uploaded_documents
  for each row execute function public.set_updated_at();

alter table public.uploaded_documents enable row level security;

drop policy if exists "uploaded_documents_select_authorized" on public.uploaded_documents;
create policy "uploaded_documents_select_authorized"
  on public.uploaded_documents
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

drop policy if exists "uploaded_documents_insert_authorized" on public.uploaded_documents;
create policy "uploaded_documents_insert_authorized"
  on public.uploaded_documents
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

drop policy if exists "uploaded_documents_update_authorized" on public.uploaded_documents;
create policy "uploaded_documents_update_authorized"
  on public.uploaded_documents
  for update
  to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());

drop policy if exists "uploaded_documents_delete_authorized" on public.uploaded_documents;
create policy "uploaded_documents_delete_authorized"
  on public.uploaded_documents
  for delete
  to authenticated
  using (owner_id = auth.uid() or public.is_admin());

grant select, insert, update, delete on public.uploaded_documents to authenticated;

-- Private Storage Bucket (never public)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'bioscope-research-uploads',
  'bioscope-research-uploads',
  false,
  10485760,
  array[
    'application/json',
    'text/csv',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/pdf',
    'text/plain',
    'text/markdown'
  ]
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit;

-- Private Storage Object RLS scoped to owner UUID prefix
drop policy if exists "bioscope_uploads_owner_select" on storage.objects;
create policy "bioscope_uploads_owner_select"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'bioscope-research-uploads'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

drop policy if exists "bioscope_uploads_owner_insert" on storage.objects;
create policy "bioscope_uploads_owner_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'bioscope-research-uploads'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.current_user_role() in ('researcher', 'administrator')
  );

drop policy if exists "bioscope_uploads_owner_delete" on storage.objects;
create policy "bioscope_uploads_owner_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'bioscope-research-uploads'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );
