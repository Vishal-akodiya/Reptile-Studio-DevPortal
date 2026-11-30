-- Read-only diagnostic for the Idea Vault tables.
-- Run in Supabase -> SQL Editor if the portal still cannot read public.ideas.

select
    table_name,
    ordinal_position,
    column_name,
    data_type,
    is_nullable,
    column_default
from information_schema.columns
where table_schema = 'public'
  and table_name in (
      'ideas',
      'idea_votes', 'ideas_vote',
      'idea_comments', 'ideas_comment'
  )
order by table_name, ordinal_position;

select
    tablename,
    policyname,
    cmd,
    roles,
    qual,
    with_check
from pg_policies
where schemaname = 'public'
  and tablename in (
      'ideas',
      'idea_votes', 'ideas_vote',
      'idea_comments', 'ideas_comment'
  )
order by tablename, policyname;
