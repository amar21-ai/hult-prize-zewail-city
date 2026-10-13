-- New registrations show in the admin menu counter until someone on the board
-- opens the Registrations tab, like unread messages.
alter table public.participants add column seen_at timestamptz;

-- Everyone registered so far has already been seen.
update public.participants set seen_at = now();

-- Staff can only mark registrations as seen; they still can't edit them.
create or replace function public.mark_registrations_seen()
returns void
language sql
security definer
set search_path = public
as $$
  update public.participants set seen_at = now() where seen_at is null and public.is_staff();
$$;

revoke all on function public.mark_registrations_seen() from public, anon;
grant execute on function public.mark_registrations_seen() to authenticated;
