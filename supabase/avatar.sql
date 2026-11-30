-- Run this once in Supabase → SQL Editor.
-- It adds avatar storage to public.profiles so avatar customization is saved in
-- Supabase and follows the account across devices (and shows in the team roster).

alter table public.profiles
    add column if not exists avatar jsonb not null default '{}'::jsonb;

-- Let a signed-in member update their own profile row (needed for avatar/handle saves).
-- Recreate this named policy so an older, overly restrictive version cannot linger.
drop policy if exists profiles_self_update on public.profiles;
create policy profiles_self_update
    on public.profiles
    for update
    to authenticated
    using (auth.uid() = id)
    with check (auth.uid() = id);
