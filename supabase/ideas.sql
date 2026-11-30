-- Reptile Studio Dev Portal v2 — Idea Vault
-- Safe to re-run. Creates new tables only; nothing existing is altered or deleted.
-- Run in Supabase → SQL Editor.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------- ideas
create table if not exists public.ideas (
    id uuid primary key default gen_random_uuid(),
    title text not null check (char_length(title) between 1 and 140),
    summary text default '',
    description text default '',
    category text not null default 'Other',
    project_id uuid references public.projects(id) on delete set null,
    creator_id uuid not null references public.profiles(id) on delete cascade,
    priority text not null default 'Medium',
    status text not null default 'New',
    difficulty text not null default 'Medium',
    impact text not null default 'Moderate',
    tags text[] not null default '{}',
    reference_links text[] not null default '{}',
    linked_task_id uuid references public.tasks(id) on delete set null,
    linked_project_id uuid references public.projects(id) on delete set null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create index if not exists ideas_creator_idx on public.ideas (creator_id);
create index if not exists ideas_project_idx on public.ideas (project_id);
create index if not exists ideas_status_idx on public.ideas (status);
create index if not exists ideas_category_idx on public.ideas (category);
create index if not exists ideas_updated_idx on public.ideas (updated_at desc);

-- ---------------------------------------------------------------- votes
create table if not exists public.idea_votes (
    idea_id uuid not null references public.ideas(id) on delete cascade,
    user_id uuid not null references public.profiles(id) on delete cascade,
    created_at timestamptz not null default now(),
    primary key (idea_id, user_id)
);

-- ---------------------------------------------------------------- comments
create table if not exists public.idea_comments (
    id uuid primary key default gen_random_uuid(),
    idea_id uuid not null references public.ideas(id) on delete cascade,
    author_id uuid not null references public.profiles(id) on delete cascade,
    body text not null check (char_length(body) between 1 and 2000),
    created_at timestamptz not null default now()
);

create index if not exists idea_comments_idea_idx on public.idea_comments (idea_id, created_at);

-- ---------------------------------------------------------------- RLS
alter table public.ideas         enable row level security;
alter table public.idea_votes    enable row level security;
alter table public.idea_comments enable row level security;

drop policy if exists ideas_read on public.ideas;
drop policy if exists ideas_insert on public.ideas;
drop policy if exists ideas_update on public.ideas;
drop policy if exists ideas_delete on public.ideas;

create policy ideas_read on public.ideas
    for select to authenticated
    using (exists (select 1 from public.profiles p where p.id = auth.uid()));

create policy ideas_insert on public.ideas
    for insert to authenticated
    with check (creator_id = auth.uid()
        and exists (select 1 from public.profiles p where p.id = auth.uid()));

create policy ideas_update on public.ideas
    for update to authenticated
    using (exists (select 1 from public.profiles p where p.id = auth.uid()))
    with check (exists (select 1 from public.profiles p where p.id = auth.uid()));

create policy ideas_delete on public.ideas
    for delete to authenticated
    using (creator_id = auth.uid()
        or exists (select 1 from public.profiles p where p.id = auth.uid() and p.access_role = 'Admin'));

drop policy if exists idea_votes_read on public.idea_votes;
drop policy if exists idea_votes_insert on public.idea_votes;
drop policy if exists idea_votes_delete on public.idea_votes;

create policy idea_votes_read on public.idea_votes
    for select to authenticated
    using (exists (select 1 from public.profiles p where p.id = auth.uid()));

create policy idea_votes_insert on public.idea_votes
    for insert to authenticated
    with check (user_id = auth.uid());

create policy idea_votes_delete on public.idea_votes
    for delete to authenticated
    using (user_id = auth.uid());

drop policy if exists idea_comments_read on public.idea_comments;
drop policy if exists idea_comments_insert on public.idea_comments;
drop policy if exists idea_comments_delete on public.idea_comments;

create policy idea_comments_read on public.idea_comments
    for select to authenticated
    using (exists (select 1 from public.profiles p where p.id = auth.uid()));

create policy idea_comments_insert on public.idea_comments
    for insert to authenticated
    with check (author_id = auth.uid());

create policy idea_comments_delete on public.idea_comments
    for delete to authenticated
    using (author_id = auth.uid()
        or exists (select 1 from public.profiles p where p.id = auth.uid() and p.access_role = 'Admin'));

-- ---------------------------------------------------------------- realtime
-- The client subscribes to these tables; add them to the realtime publication
-- when the project has not enabled it globally.
do $$
begin
    begin
        alter publication supabase_realtime add table public.ideas;
    exception when duplicate_object then null;
    end;
    begin
        alter publication supabase_realtime add table public.idea_votes;
    exception when duplicate_object then null;
    end;
    begin
        alter publication supabase_realtime add table public.idea_comments;
    exception when duplicate_object then null;
    end;
end $$;
