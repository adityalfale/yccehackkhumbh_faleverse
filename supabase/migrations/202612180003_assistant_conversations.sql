-- BioScope Phase 7 & Phase 8 Extension — Assistant Conversations & Extended Evaluation Metadata
-- Run manually in Supabase SQL Editor after Phase 3 and Phase 5 migrations.
-- Does not alter RLS or expose private user tables without explicit ownership checks.

create table if not exists public.assistant_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  title text not null check (char_length(title) between 2 and 160),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.assistant_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.assistant_conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) between 1 and 12000),
  tool_activity jsonb not null default '[]'::jsonb,
  sources jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- Extended Phase 8 fields for published evaluation evidence (optional nullable columns)
alter table public.report_metrics
  add column if not exists evaluation_method text not null default '',
  add column if not exists evaluation_date text not null default '',
  add column if not exists training_period text not null default '',
  add column if not exists source_citation text not null default '';

create index if not exists idx_assistant_conversations_user
  on public.assistant_conversations(user_id, updated_at desc);

create index if not exists idx_assistant_messages_conversation
  on public.assistant_messages(conversation_id, created_at asc);

drop trigger if exists trg_assistant_conversations_updated_at on public.assistant_conversations;
create trigger trg_assistant_conversations_updated_at
  before update on public.assistant_conversations
  for each row execute function public.set_updated_at();

alter table public.assistant_conversations enable row level security;
alter table public.assistant_messages enable row level security;

drop policy if exists "assistant_conversations_owner_select" on public.assistant_conversations;
create policy "assistant_conversations_owner_select"
  on public.assistant_conversations
  for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "assistant_conversations_owner_insert" on public.assistant_conversations;
create policy "assistant_conversations_owner_insert"
  on public.assistant_conversations
  for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "assistant_conversations_owner_update" on public.assistant_conversations;
create policy "assistant_conversations_owner_update"
  on public.assistant_conversations
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "assistant_conversations_owner_delete" on public.assistant_conversations;
create policy "assistant_conversations_owner_delete"
  on public.assistant_conversations
  for delete
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "assistant_messages_owner_select" on public.assistant_messages;
create policy "assistant_messages_owner_select"
  on public.assistant_messages
  for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "assistant_messages_owner_insert" on public.assistant_messages;
create policy "assistant_messages_owner_insert"
  on public.assistant_messages
  for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1
      from public.assistant_conversations c
      where c.id = conversation_id
        and c.user_id = auth.uid()
    )
  );

drop policy if exists "assistant_messages_owner_delete" on public.assistant_messages;
create policy "assistant_messages_owner_delete"
  on public.assistant_messages
  for delete
  to authenticated
  using (user_id = auth.uid());

grant select, insert, update, delete on public.assistant_conversations to authenticated;
grant select, insert, delete on public.assistant_messages to authenticated;
