-- Hult Prize at Zewail City: initial schema
-- Every table has RLS. Anonymous visitors only read published, non-deleted,
-- consented content. Staff (admin | editor) write through authenticated policies.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('admin', 'editor');
create type public.content_status as enum ('draft', 'published');
create type public.event_type as enum (
  'orientation', 'open_session', 'team_session', 'pitch_clinic',
  'competition_day', 'workshop', 'other'
);
create type public.person_role as enum ('speaker', 'mentor', 'judge', 'host');
create type public.academy_track as enum ('open', 'team');

-- ---------------------------------------------------------------------------
-- Profiles and role helpers
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  display_name text,
  -- null = account exists but has no access (e.g. a stray sign-up)
  role public.user_role,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.my_role()
returns public.user_role
language sql stable security definer set search_path = public
as $$ select role from public.profiles where id = auth.uid() $$;

create or replace function public.is_staff()
returns boolean
language sql stable security definer set search_path = public
as $$ select coalesce(public.my_role() in ('admin', 'editor'), false) $$;

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$ select coalesce(public.my_role() = 'admin', false) $$;

-- New auth user -> profile. The very first user becomes admin. Invited users
-- become editors (an admin can promote them). Uninvited sign-ups get no role.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  new_role public.user_role;
begin
  if not exists (select 1 from public.profiles where role = 'admin') then
    new_role := 'admin';
  elsif new.invited_at is not null then
    new_role := 'editor';
  else
    new_role := null;
  end if;

  insert into public.profiles (id, email, display_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)),
    new_role
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Only admins change roles, and there must always be at least one admin.
create or replace function public.guard_profile_role()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if tg_op = 'UPDATE' and new.role is distinct from old.role then
    if auth.uid() is not null and not public.is_admin() then
      raise exception 'Only admins can change roles';
    end if;
  end if;

  if (tg_op = 'DELETE' and old.role = 'admin')
     or (tg_op = 'UPDATE' and old.role = 'admin' and new.role is distinct from 'admin') then
    if (select count(*) from public.profiles where role = 'admin' and id <> old.id) < 1 then
      raise exception 'The site must keep at least one admin';
    end if;
  end if;

  return coalesce(new, old);
end;
$$;

create trigger profiles_guard_role
  before update or delete on public.profiles
  for each row execute function public.guard_profile_role();

-- ---------------------------------------------------------------------------
-- Shared trigger functions
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Editors may only move their own rows to/from the trash.
create or replace function public.guard_soft_delete()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if new.deleted_at is distinct from old.deleted_at
     and auth.uid() is not null
     and not public.is_admin()
     and old.created_by is distinct from auth.uid() then
    raise exception 'Editors can only delete or restore their own items';
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Audit log
-- ---------------------------------------------------------------------------
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  actor_name text,
  action text not null,           -- insert | update | delete | trash | restore | publish | unpublish
  table_name text not null,
  record_id text,
  record_label text,
  changed_fields text[],
  created_at timestamptz not null default now()
);

create or replace function public.audit_row()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  rec jsonb;
  old_rec jsonb;
  act text;
  fields text[];
  label text;
begin
  if tg_op = 'DELETE' then
    rec := to_jsonb(old);
  else
    rec := to_jsonb(new);
  end if;

  act := lower(tg_op);

  if tg_op = 'UPDATE' then
    old_rec := to_jsonb(old);
    select array_agg(key order by key) into fields
    from jsonb_each(rec) n
    where n.value is distinct from old_rec -> n.key
      and n.key not in ('updated_at');

    if fields is null then
      return new;  -- nothing meaningful changed
    end if;

    if 'deleted_at' = any (fields) then
      act := case when rec ->> 'deleted_at' is null then 'restore' else 'trash' end;
    elsif 'status' = any (fields) then
      act := case when rec ->> 'status' = 'published' then 'publish' else 'unpublish' end;
    end if;
  end if;

  label := coalesce(rec ->> 'title', rec ->> 'name', rec ->> 'question', rec ->> 'slug', rec ->> 'email');

  insert into public.audit_log (actor_id, actor_name, action, table_name, record_id, record_label, changed_fields)
  values (
    auth.uid(),
    (select coalesce(display_name, email) from public.profiles where id = auth.uid()),
    act,
    tg_table_name,
    coalesce(rec ->> 'id', rec ->> 'season_id', rec ->> 'event_id'),
    left(label, 200),
    fields
  );

  return coalesce(new, old);
end;
$$;

-- ---------------------------------------------------------------------------
-- Seasons
-- ---------------------------------------------------------------------------
create table public.seasons (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  is_current boolean not null default false,
  start_date date,
  end_date date,
  competition_published boolean not null default false,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index seasons_one_current on public.seasons (is_current) where is_current;

create table public.season_stats (
  season_id uuid primary key references public.seasons (id) on delete cascade,
  registered_count integer check (registered_count >= 0),
  attended_any_session_count integer check (attended_any_session_count >= 0),
  teams_formed_count integer check (teams_formed_count >= 0),
  finalists_count integer check (finalists_count >= 0),
  regionals_team_count integer check (regionals_team_count >= 0),
  updated_at timestamptz not null default now()
);

-- Make exactly one season current: flipping one on flips the others off.
create or replace function public.set_current_season(target uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can change the current season';
  end if;
  update public.seasons set is_current = false where is_current and id <> target;
  update public.seasons set is_current = true where id = target;
end;
$$;

-- ---------------------------------------------------------------------------
-- People directory (speakers, mentors, judges)
-- ---------------------------------------------------------------------------
create table public.people (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  headline text,
  bio text,
  photo_path text,
  photo_alt text,
  link text,
  status public.content_status not null default 'draft',
  deleted_at timestamptz,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint people_photo_alt check (photo_path is null or coalesce(trim(photo_alt), '') <> '')
);

-- ---------------------------------------------------------------------------
-- Events
-- ---------------------------------------------------------------------------
create table public.events (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons (id) on delete restrict,
  type public.event_type not null,
  title text not null,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  date timestamptz,
  location text,
  summary text,
  points_covered text[] not null default '{}',
  attendee_count integer check (attendee_count >= 0),
  registrations_count integer check (registrations_count >= 0),
  feedback_score numeric(3, 1) check (feedback_score between 0 and 10),
  schools_represented integer check (schools_represented >= 0),
  cover_image_id uuid,  -- fk added after event_images exists
  status public.content_status not null default 'draft',
  deleted_at timestamptz,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index events_season_idx on public.events (season_id, date desc);

create table public.event_images (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  path text not null,
  width integer,
  height integer,
  alt text not null check (trim(alt) <> ''),
  caption text,
  sort_order integer not null default 0,
  -- Photos are public only when the uploader confirms the people shown agreed.
  show_publicly boolean not null default false,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index event_images_event_idx on public.event_images (event_id, sort_order);

alter table public.events
  add constraint events_cover_image_fk
  foreign key (cover_image_id) references public.event_images (id) on delete set null;

create table public.event_people (
  event_id uuid not null references public.events (id) on delete cascade,
  person_id uuid not null references public.people (id) on delete cascade,
  role public.person_role not null,
  sort_order integer not null default 0,
  primary key (event_id, person_id, role)
);

-- ---------------------------------------------------------------------------
-- Academy
-- ---------------------------------------------------------------------------
create table public.academy_sessions (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons (id) on delete cascade,
  track public.academy_track not null,
  number integer not null check (number > 0),
  title text not null,
  content text,
  deliverable text,
  event_id uuid references public.events (id) on delete set null,
  slides_url text,
  recording_url text,
  status public.content_status not null default 'draft',
  deleted_at timestamptz,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index academy_sessions_unique_number
  on public.academy_sessions (season_id, track, number) where deleted_at is null;

-- ---------------------------------------------------------------------------
-- Startups and competition
-- ---------------------------------------------------------------------------
create table public.startups (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons (id) on delete restrict,
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  tagline text,
  problem text,
  solution text,
  description text,
  stage text,
  schools text,
  member_names text,
  logo_path text,
  links jsonb not null default '[]'::jsonb,  -- [{ "label": "...", "url": "..." }]
  status public.content_status not null default 'draft',
  show_publicly boolean not null default false,  -- consent flag
  deleted_at timestamptz,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.startup_images (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid not null references public.startups (id) on delete cascade,
  path text not null,
  width integer,
  height integer,
  alt text not null check (trim(alt) <> ''),
  caption text,
  sort_order integer not null default 0,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.competition_results (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  startup_id uuid not null references public.startups (id) on delete cascade,
  placement integer check (placement > 0),
  award text,
  judges_note text,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_id, startup_id)
);

-- ---------------------------------------------------------------------------
-- Team
-- ---------------------------------------------------------------------------
create table public.committees (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons (id) on delete cascade,
  name text not null,
  description text,
  requirements text,
  sort_order integer not null default 0,
  status public.content_status not null default 'published',
  deleted_at timestamptz,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.board_members (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons (id) on delete cascade,
  committee_id uuid references public.committees (id) on delete set null,
  name text not null,
  role_title text not null,
  photo_path text,
  photo_alt text,
  bio text,
  is_lead boolean not null default false,
  sort_order integer not null default 0,
  status public.content_status not null default 'draft',
  deleted_at timestamptz,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint board_members_photo_alt check (photo_path is null or coalesce(trim(photo_alt), '') <> '')
);

-- ---------------------------------------------------------------------------
-- Sponsors, announcements, FAQ, pages, settings
-- ---------------------------------------------------------------------------
create table public.sponsors (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons (id) on delete cascade,
  name text not null,
  logo_path text,
  tier text,
  website text,
  sort_order integer not null default 0,
  status public.content_status not null default 'draft',
  deleted_at timestamptz,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  body text,  -- markdown, rendered without raw HTML
  published_at timestamptz,
  status public.content_status not null default 'draft',
  deleted_at timestamptz,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  sort_order integer not null default 0,
  status public.content_status not null default 'draft',
  deleted_at timestamptz,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null,
  -- [{ "id": "...", "heading": "...", "body": "markdown" }]
  blocks jsonb not null default '[]'::jsonb,
  status public.content_status not null default 'draft',
  deleted_at timestamptz,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.site_settings (
  id integer primary key default 1 check (id = 1),
  hero_title text,
  hero_subtitle text,
  footer_text text,
  contact_email text,
  -- [{ "network": "instagram", "url": "..." }]
  social_links jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text,
  message text not null,
  ip_hash text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index contact_messages_ip_idx on public.contact_messages (ip_hash, created_at desc);

-- ---------------------------------------------------------------------------
-- Triggers: updated_at, soft-delete guard, audit
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'seasons', 'season_stats', 'people', 'events', 'event_images',
    'academy_sessions', 'startups', 'startup_images', 'competition_results',
    'committees', 'board_members', 'sponsors', 'announcements', 'faqs', 'pages',
    'site_settings'
  ] loop
    execute format(
      'create trigger %I before update on public.%I for each row execute function public.set_updated_at()',
      t || '_updated_at', t);
  end loop;

  foreach t in array array[
    'people', 'events', 'academy_sessions', 'startups', 'committees',
    'board_members', 'sponsors', 'announcements', 'faqs', 'pages'
  ] loop
    execute format(
      'create trigger %I before update on public.%I for each row execute function public.guard_soft_delete()',
      t || '_guard_soft_delete', t);
  end loop;

  foreach t in array array[
    'profiles', 'seasons', 'season_stats', 'people', 'events', 'event_images', 'event_people',
    'academy_sessions', 'startups', 'startup_images', 'competition_results',
    'committees', 'board_members', 'sponsors', 'announcements', 'faqs', 'pages',
    'site_settings'
  ] loop
    execute format(
      'create trigger %I after insert or update or delete on public.%I for each row execute function public.audit_row()',
      t || '_audit', t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.audit_log enable row level security;
alter table public.seasons enable row level security;
alter table public.season_stats enable row level security;
alter table public.people enable row level security;
alter table public.events enable row level security;
alter table public.event_images enable row level security;
alter table public.event_people enable row level security;
alter table public.academy_sessions enable row level security;
alter table public.startups enable row level security;
alter table public.startup_images enable row level security;
alter table public.competition_results enable row level security;
alter table public.committees enable row level security;
alter table public.board_members enable row level security;
alter table public.sponsors enable row level security;
alter table public.announcements enable row level security;
alter table public.faqs enable row level security;
alter table public.pages enable row level security;
alter table public.site_settings enable row level security;
alter table public.contact_messages enable row level security;

-- Profiles: staff see the team; you can edit your own name; admins manage everyone.
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_staff());
create policy profiles_update_self on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_admin_update on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy profiles_admin_delete on public.profiles for delete to authenticated
  using (public.is_admin());

-- Audit log: staff can read; only triggers write.
create policy audit_select on public.audit_log for select to authenticated
  using (public.is_staff());

-- Seasons and their stats: public read; admins manage seasons; staff edit stats.
create policy seasons_read on public.seasons for select to anon, authenticated using (true);
create policy seasons_admin_write on public.seasons for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy season_stats_read on public.season_stats for select to anon, authenticated using (true);
create policy season_stats_staff_insert on public.season_stats for insert to authenticated
  with check (public.is_staff());
create policy season_stats_staff_update on public.season_stats for update to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- Standard content tables: published + not deleted is public; staff read and
-- write everything; only admins hard delete.
do $$
declare
  t text;
begin
  foreach t in array array[
    'people', 'events', 'academy_sessions', 'committees', 'board_members',
    'sponsors', 'announcements', 'faqs', 'pages'
  ] loop
    execute format($f$
      create policy %1$s_public_read on public.%1$I for select to anon, authenticated
        using ((status = 'published' and deleted_at is null) or public.is_staff())
    $f$, t);
    execute format($f$
      create policy %1$s_staff_insert on public.%1$I for insert to authenticated
        with check (public.is_staff())
    $f$, t);
    execute format($f$
      create policy %1$s_staff_update on public.%1$I for update to authenticated
        using (public.is_staff()) with check (public.is_staff())
    $f$, t);
    execute format($f$
      create policy %1$s_admin_delete on public.%1$I for delete to authenticated
        using (public.is_admin())
    $f$, t);
  end loop;
end;
$$;

-- Startups additionally need the consent flag.
create policy startups_public_read on public.startups for select to anon, authenticated
  using ((status = 'published' and deleted_at is null and show_publicly) or public.is_staff());
create policy startups_staff_insert on public.startups for insert to authenticated
  with check (public.is_staff());
create policy startups_staff_update on public.startups for update to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy startups_admin_delete on public.startups for delete to authenticated
  using (public.is_admin());

-- Child tables: visible when the parent is visible (parent RLS applies inside
-- the subquery). Staff manage them; editors may remove images they uploaded.
create policy event_images_public_read on public.event_images for select to anon, authenticated
  using (
    public.is_staff()
    or (show_publicly and exists (select 1 from public.events e where e.id = event_id))
  );
create policy event_images_staff_insert on public.event_images for insert to authenticated
  with check (public.is_staff());
create policy event_images_staff_update on public.event_images for update to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy event_images_delete on public.event_images for delete to authenticated
  using (public.is_admin() or (public.is_staff() and created_by = auth.uid()));

create policy startup_images_public_read on public.startup_images for select to anon, authenticated
  using (public.is_staff() or exists (select 1 from public.startups s where s.id = startup_id));
create policy startup_images_staff_insert on public.startup_images for insert to authenticated
  with check (public.is_staff());
create policy startup_images_staff_update on public.startup_images for update to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy startup_images_delete on public.startup_images for delete to authenticated
  using (public.is_admin() or (public.is_staff() and created_by = auth.uid()));

create policy event_people_public_read on public.event_people for select to anon, authenticated
  using (
    public.is_staff()
    or (exists (select 1 from public.events e where e.id = event_id)
        and exists (select 1 from public.people p where p.id = person_id))
  );
create policy event_people_staff_write on public.event_people for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- Results are public only once the season's competition section is published.
create policy competition_results_public_read on public.competition_results for select to anon, authenticated
  using (
    public.is_staff()
    or exists (
      select 1
      from public.events e
      join public.seasons s on s.id = e.season_id
      join public.startups st on st.id = startup_id
      where e.id = event_id and s.competition_published
    )
  );
create policy competition_results_staff_insert on public.competition_results for insert to authenticated
  with check (public.is_staff());
create policy competition_results_staff_update on public.competition_results for update to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy competition_results_admin_delete on public.competition_results for delete to authenticated
  using (public.is_admin() or (public.is_staff() and created_by = auth.uid()));

-- Settings: public read, admin write.
create policy site_settings_read on public.site_settings for select to anon, authenticated using (true);
create policy site_settings_admin_write on public.site_settings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Contact messages: inserted server-side (service role) after validation and
-- rate limiting; staff can read and mark as read; admins delete.
create policy contact_messages_staff_read on public.contact_messages for select to authenticated
  using (public.is_staff());
create policy contact_messages_staff_update on public.contact_messages for update to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy contact_messages_admin_delete on public.contact_messages for delete to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Trash purge: soft-deleted rows older than 30 days are removed daily.
-- ---------------------------------------------------------------------------
create or replace function public.purge_trash()
returns void
language plpgsql security definer set search_path = public
as $$
declare
  t text;
begin
  foreach t in array array[
    'events', 'people', 'academy_sessions', 'startups', 'committees',
    'board_members', 'sponsors', 'announcements', 'faqs', 'pages'
  ] loop
    execute format(
      'delete from public.%I where deleted_at is not null and deleted_at < now() - interval ''30 days''', t);
  end loop;
end;
$$;
revoke execute on function public.purge_trash() from public, anon, authenticated;

do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('purge-trash', '17 3 * * *', 'select public.purge_trash()');
exception when others then
  raise notice 'pg_cron unavailable; schedule public.purge_trash() manually';
end;
$$;

-- ---------------------------------------------------------------------------
-- Storage: one public bucket for media; staff upload, admins or the uploader delete.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 10485760, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy media_staff_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.is_staff());
create policy media_staff_update on storage.objects for update to authenticated
  using (bucket_id = 'media' and public.is_staff());
create policy media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (public.is_admin() or owner = auth.uid()));
