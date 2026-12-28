-- Apply only to the dedicated NextMedia project, never the existing Veyrion database.
begin;
create table if not exists public.nm_editors (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.nm_editors enable row level security;
revoke all on public.nm_editors from anon, authenticated;
grant select on public.nm_editors to authenticated;
create policy "editor sees own membership" on public.nm_editors
  for select to authenticated using (user_id = (select auth.uid()));
create table if not exists public.nm_entries (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('article','announcement','work','member')),
  category text check (category is null or category in ('interview','report','video','podcast')),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  title_ro text not null check (length(trim(title_ro)) between 1 and 150),
  title_en text not null check (length(trim(title_en)) between 1 and 150),
  summary_ro text not null check (length(summary_ro) <= 500),
  summary_en text not null check (length(summary_en) <= 500),
  body_ro text not null default '' check (length(body_ro) <= 30000),
  body_en text not null default '' check (length(body_en) <= 30000),
  external_url text check (external_url is null or (external_url ~ '^https://' and length(external_url) <= 2048)),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'published' or published_at is not null),
  check (kind <> 'work' or category is not null)
);
alter table public.nm_entries enable row level security;
revoke all on public.nm_entries from anon, authenticated;
grant select on public.nm_entries to anon, authenticated;
grant insert, update on public.nm_entries to authenticated;
create policy "public published entries" on public.nm_entries for select to anon,authenticated
  using (status = 'published' and published_at <= now());
create policy "editors read all entries" on public.nm_entries for select to authenticated
  using (exists(select 1 from public.nm_editors e where e.user_id=(select auth.uid())));
create policy "editors insert" on public.nm_entries for insert to authenticated
  with check (exists(select 1 from public.nm_editors e where e.user_id=(select auth.uid())));
create policy "editors update" on public.nm_entries for update to authenticated
  using (exists(select 1 from public.nm_editors e where e.user_id=(select auth.uid())))
  with check (exists(select 1 from public.nm_editors e where e.user_id=(select auth.uid())));
create index nm_entries_public_feed on public.nm_entries(kind,published_at desc) where status='published';
commit;
-- Create editor accounts through the Auth dashboard, with public signups disabled.
-- Grant editor membership only to confirmed account IDs through a trusted administrator.
-- Test anon cannot read drafts or write; noneditor cannot write; editor can create,
-- publish and archive; public sees published content only. No service key belongs in frontend.
