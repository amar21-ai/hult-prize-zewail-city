-- What a person does for the club (mentor, judge…), chosen in their profile.
-- Roles from the events they took part in are added on top when shown publicly.
alter table public.people
  add column roles public.person_role[] not null default '{}';
