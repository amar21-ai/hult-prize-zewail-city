-- Season-level "schools represented" for the home page impact numbers.
-- (Per-event schools_represented can't be summed without double counting.)
alter table public.season_stats
  add column if not exists schools_count integer check (schools_count >= 0);
