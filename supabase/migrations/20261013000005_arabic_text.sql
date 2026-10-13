-- Optional Arabic versions of admin-written text. The Arabic site shows them
-- where filled in, and falls back to the English text otherwise.
-- Page sections keep theirs inside the blocks JSON (heading_ar, body_ar).
alter table public.announcements
  add column title_ar text,
  add column body_ar text,
  add column cta_label_ar text check (cta_label_ar is null or length(trim(cta_label_ar)) between 1 and 40);

alter table public.faqs
  add column question_ar text,
  add column answer_ar text;

alter table public.academy_sessions
  add column title_ar text,
  add column content_ar text,
  add column deliverable_ar text;

alter table public.pages
  add column title_ar text;
