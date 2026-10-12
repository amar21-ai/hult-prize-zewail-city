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

-- About the Hult Prize. Facts from hultprize.org and winners' press (checked October 2026).
insert into public.pages (slug, title, status, blocks)
values (
  'about-the-competition',
  'About the Hult Prize',
  'published',
  '[
  {
    "id": "what-it-is",
    "heading": "The world''s largest student startup competition",
    "body": "Every year, the EF Hult Prize challenges university students to build **for-profit startups that tackle global issues**. Each startup must directly support at least one of the **UN Sustainable Development Goals**.\n\nIts mission: to empower the next generation of entrepreneurs to solve critical social and environmental challenges through business.",
    "image_path": null,
    "image_alt": null
  },
  {
    "id": "how-it-started",
    "heading": "How it started",
    "body": "The Hult Prize began at **Hult International Business School** and has run every year since 2010. The US$1M prize is funded each year by the **Hult family**, founders and owners of **EF Education First**.\n\nThe foundation works on three pillars: **education** (entrepreneurship training and tools), **investment** (funding social enterprises) and **community** (a global network of changemakers).",
    "image_path": null,
    "image_alt": null
  },
  {
    "id": "who-can-compete",
    "heading": "Who can compete",
    "body": "- Teams of **2 to 4 students**\n- Everyone **18 or older** and enrolled in a degree programme (undergraduate or graduate)\n- A **for-profit** business that supports at least one UN Sustainable Development Goal\n\nTo enter, teams prepare a **4-minute pitch video**, a **pitch deck** and a **one-page summary** of their startup.",
    "image_path": null,
    "image_alt": null
  },
  {
    "id": "recent-winners",
    "heading": "Recent winners",
    "body": "- **2026: Flow Guard Solutions** (King Abdullah University of Science and Technology, Saudi Arabia). AI-powered smart water meters that spot unusual water use and can shut off supply remotely. The team first won the Hult Prize Saudi Arabia national competition.\n- **2025: Stick ''Em** (Singapore). STEAM kits that teach children engineering with chopsticks, 3D-printed parts and simple electronics.\n- **2024: Korion Health**\n- **2022: Ecobana**\n- **2019: Rutopía**",
    "image_path": null,
    "image_alt": null
  },
  {
    "id": "at-zewail-city",
    "heading": "Hult Prize at Zewail City",
    "body": "We run the **campus qualifier** at Zewail City: workshops through the Academy, mentoring, and a campus competition where teams pitch for a place in the next round.\n\nLooking for teammates? Use [Find a team](/find-a-team). Questions? See [FAQ & contact](/faq).",
    "image_path": null,
    "image_alt": null
  }
]'::jsonb
);
