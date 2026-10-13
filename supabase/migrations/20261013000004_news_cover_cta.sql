-- News posts: an optional cover image (a poster is shown whole, never cropped)
-- and an optional call-to-action button, e.g. "Register now" linking to a form.
alter table public.announcements
  add column cover_path text,
  add column cover_alt text,
  add column cta_label text check (cta_label is null or length(trim(cta_label)) between 1 and 40),
  add column cta_url text check (cta_url is null or cta_url ~ '^https://'),
  add constraint announcements_cover_alt check (cover_path is null or coalesce(trim(cover_alt), '') <> '');
