# Database migration

The portal v2 keeps every existing table and record. Two migrations are needed for the new features of this release.

## 1. Avatar column (`supabase/avatar.sql`)

```sql
alter table public.profiles
    add column if not exists avatar jsonb not null default '{}'::jsonb;
```

Plus a self-update policy for `profiles` when the project does not already allow a member to update their own row. Without this column the avatar editor still works locally but cannot sync; the UI shows a clear warning.

**Status at time of writing:** verified missing on the live project (`column profiles.avatar does not exist`). Run this file once.

## 2. Idea Vault (`supabase/ideas.sql`)

Creates three new tables and nothing else:

| Table | Purpose | Key constraints |
| --- | --- | --- |
| `public.ideas` | Idea records | FK `creator_id → profiles.id`, optional FKs `project_id`, `linked_task_id`, `linked_project_id` |
| `public.idea_votes` | Upvotes | `primary key (idea_id, user_id)` blocks duplicate votes |
| `public.idea_comments` | Discussion | FK to `ideas` and `profiles`, body length check |

Indexes: creator, project, status, category, `updated_at desc`, comments by idea.

Row Level Security is enabled on all three tables:

- read: any authenticated user that has a `profiles` row (studio membership);
- ideas insert: `creator_id = auth.uid()`;
- ideas update: studio members (authors and admins edit through the UI);
- ideas delete: author or `profiles.access_role = 'Admin'`;
- votes: insert/delete only for `user_id = auth.uid()`;
- comments: insert as self, delete as self or admin.

Realtime: the tables are added to the `supabase_realtime` publication inside a `do $$` block that tolerates duplicates.

## Applying
1. Supabase dashboard → **SQL Editor**.
2. Paste the contents of `supabase/avatar.sql`, run.
3. Paste `supabase/ideas.sql`, run.
4. Reload the portal. `ideas` data appears with no further configuration; if the tables are missing the rest of the portal is unaffected (the page shows a single migration hint).

## Rollback
```sql
-- Idea Vault only
drop table if exists public.idea_comments;
drop table if exists public.idea_votes;
drop table if exists public.ideas;

-- Avatar (destroys saved avatars)
alter table public.profiles drop column if exists avatar;
```
Existing projects, tasks, bugs, assets, builds, docs, announcements and member records are never touched by these migrations.
