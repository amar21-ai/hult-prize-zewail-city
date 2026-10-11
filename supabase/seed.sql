-- Seed: ONLY the facts given in the brief. No invented names, numbers or events.

insert into public.seasons (name, slug, is_current)
values ('2026/27', '2026-27', true);

insert into public.season_stats (season_id)
select id from public.seasons where slug = '2026-27';

insert into public.site_settings (id) values (1);

-- Committees: structure only, descriptions left empty for the board to fill.
insert into public.committees (season_id, name, sort_order, status)
select s.id, c.name, c.ord, 'published'
from public.seasons s,
  (values
    ('Deputy Campus Director''s area', 1),
    ('Startup Coordination', 2),
    ('Judges & Mentors Relations', 3),
    ('Media & Content', 4),
    ('Fundraising & Partnerships', 5),
    ('Events & Logistics', 6)
  ) as c(name, ord)
where s.slug = '2026-27';

-- Academy: open track (4) and team track (8).
insert into public.academy_sessions (season_id, track, number, title, content, deliverable, status)
select s.id, a.track::public.academy_track, a.num, a.title, a.content, a.deliverable, 'published'
from public.seasons s,
  (values
    ('open', 1, 'Entrepreneurial Mindset',
      'How founders think; why entrepreneurship matters; from idea to opportunity.', null),
    ('open', 2, 'What is Innovation',
      'Innovation versus invention; where ideas come from; innovation in science and deep tech.', null),
    ('open', 3, 'Ideation Bootcamp',
      'Hands-on idea generation. Teams form around problems in one energetic session.', null),
    ('open', 4, 'Navigating the Ecosystem',
      'Competitions, incubators, accelerators, funding: what exists and how to access it.', null),
    ('team', 1, 'Problem discovery & validation', null, 'A validated problem statement'),
    ('team', 2, 'Business Model Canvas', null, 'A complete first business model'),
    ('team', 3, 'Customer discovery & evidence', null, 'Tested assumptions; real customer input'),
    ('team', 4, 'Value proposition', null, 'A sharpened, testable offer'),
    ('team', 5, 'Financials & viability', null, 'A basic financial model'),
    ('team', 6, 'Go-to-market', null, 'A customer-acquisition plan'),
    ('team', 7, 'Impact & SDG framing', null, 'An impact case'),
    ('team', 8, 'Storytelling & pitch craft', null, 'A rehearsed pitch and deck')
  ) as a(track, num, title, content, deliverable)
where s.slug = '2026-27';

-- About the competition: only the three facts from the brief.
insert into public.pages (slug, title, status, blocks)
values (
  'about-the-competition',
  'About the Hult Prize',
  'published',
  jsonb_build_array(
    jsonb_build_object(
      'id', 'what-it-is',
      'heading', 'The world''s largest student social entrepreneurship competition',
      'body', 'University student teams build scalable, sustainable social enterprises to solve pressing social issues.'
    ),
    jsonb_build_object(
      'id', 'the-prize',
      'heading', 'US$1M for the winning team',
      'body', 'The winning team receives US$1M in funding.'
    )
  )
);
