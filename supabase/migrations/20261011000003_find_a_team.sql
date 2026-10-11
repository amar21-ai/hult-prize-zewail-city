-- Phase 3: "Find a team" board and registration.
-- Privacy rules: participants' emails live only in `participants` (staff-only).
-- Board posts are public only after an admin approves them. No emails or
-- phone numbers are ever stored on a public row.

create type public.seeker_kind as enum ('looking_for_team', 'looking_for_members');
create type public.seeker_status as enum ('pending', 'approved', 'rejected');
create type public.contact_method as enum ('relay', 'linkedin', 'instagram');

-- Admins can close the board once teams have formed.
alter table public.seasons add column if not exists team_board_open boolean not null default true;

create table public.participants (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 100),
  email text not null check (email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  school text,
  consent boolean not null check (consent),  -- the form can't be submitted without it
  ip_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index participants_season_idx on public.participants (season_id, created_at desc);
create index participants_ip_idx on public.participants (ip_hash, created_at desc);

create table public.team_seekers (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons (id) on delete cascade,
  participant_id uuid not null references public.participants (id) on delete cascade,
  kind public.seeker_kind not null,
  display_name text not null check (length(trim(display_name)) between 1 and 100),
  school text,
  interests text[] not null default '{}',
  looking_for text not null check (length(trim(looking_for)) between 1 and 600),
  about text check (about is null or length(about) <= 600),
  contact_method public.contact_method not null default 'relay',
  -- Public handle or profile URL. Never an email or phone number.
  contact_value text check (
    (contact_method = 'relay' and contact_value is null)
    or (contact_method <> 'relay' and contact_value is not null
        and contact_value !~ '@[^\s/]+\.[a-z]{2,}'   -- no email addresses
        and contact_value !~ '\d{7,}')               -- no phone numbers
  ),
  status public.seeker_status not null default 'pending',
  review_note text,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index team_seekers_board_idx on public.team_seekers (season_id, status, created_at desc);

-- Hashed "remove my post" tokens. No grants, no policies: service role only.
create table public.seeker_tokens (
  seeker_id uuid primary key references public.team_seekers (id) on delete cascade,
  token_hash text not null unique,
  created_at timestamptz not null default now()
);

-- Messages sent to a seeker through the club. Staff-only.
create table public.seeker_messages (
  id uuid primary key default gen_random_uuid(),
  seeker_id uuid not null references public.team_seekers (id) on delete cascade,
  sender_name text not null,
  sender_email text not null,
  message text not null,
  ip_hash text,
  forwarded_at timestamptz,
  created_at timestamptz not null default now()
);
create index seeker_messages_ip_idx on public.seeker_messages (ip_hash, created_at desc);

create trigger participants_updated_at before update on public.participants
  for each row execute function public.set_updated_at();
create trigger team_seekers_updated_at before update on public.team_seekers
  for each row execute function public.set_updated_at();
create trigger team_seekers_audit after insert or update or delete on public.team_seekers
  for each row execute function public.audit_row();

-- Moderation is logged with readable actions.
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
      return new;
    end if;

    if 'deleted_at' = any (fields) then
      act := case when rec ->> 'deleted_at' is null then 'restore' else 'trash' end;
    elsif 'status' = any (fields) then
      act := case rec ->> 'status'
        when 'published' then 'publish'
        when 'approved' then 'approve'
        when 'rejected' then 'reject'
        else 'unpublish'
      end;
    end if;
  end if;

  label := coalesce(rec ->> 'title', rec ->> 'name', rec ->> 'display_name', rec ->> 'question', rec ->> 'slug', rec ->> 'email');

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

alter table public.participants enable row level security;
alter table public.team_seekers enable row level security;
alter table public.seeker_tokens enable row level security;
alter table public.seeker_messages enable row level security;

-- Participants: staff read; admins delete. Inserts happen server-side only.
create policy participants_staff_read on public.participants for select to authenticated
  using (public.is_staff());
create policy participants_admin_delete on public.participants for delete to authenticated
  using (public.is_admin());

-- Board posts: approved posts are public; staff moderate (approve/reject/hide).
create policy team_seekers_public_read on public.team_seekers for select to anon, authenticated
  using ((status = 'approved' and deleted_at is null) or public.is_staff());
create policy team_seekers_staff_update on public.team_seekers for update to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy team_seekers_admin_delete on public.team_seekers for delete to authenticated
  using (public.is_admin());

-- Relay messages: staff read and mark forwarded; admins delete.
create policy seeker_messages_staff_read on public.seeker_messages for select to authenticated
  using (public.is_staff());
create policy seeker_messages_staff_update on public.seeker_messages for update to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy seeker_messages_admin_delete on public.seeker_messages for delete to authenticated
  using (public.is_admin());

-- Belt and braces: the token table is never exposed through the API.
revoke all on public.seeker_tokens from anon, authenticated;

-- Removed or rejected posts are purged with the rest of the trash after 30 days.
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
  delete from public.team_seekers
  where (deleted_at is not null and deleted_at < now() - interval '30 days')
     or (status = 'rejected' and updated_at < now() - interval '30 days');
end;
$$;
revoke execute on function public.purge_trash() from public, anon, authenticated;
