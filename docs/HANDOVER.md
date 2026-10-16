# Handover guide: for next year's board

This page is for the outgoing and incoming boards. It covers the two things that matter at the end of a season: **starting the new season** and **handing over access**. Nothing gets deleted: every past season stays on the site as an archive.

---

## Before the old board leaves

Do these together, ideally in one meeting with both boards.

1. **Download a backup**: *Admin → Settings → Download backup*. Keep the ZIP in the club's shared drive.
2. **Make sure the season is complete**: impact numbers (*Seasons → Numbers & details*), events published, competition results published, team page up to date. This is the record the next board inherits.
3. **Invite the new board** (*Admin → Users → Invite someone*):
   - Invite the new director and deputy as **Admin**. Everyone else can start as **Editor**.
   - Check each person can sign in and set their password.
4. **Hand over admin rights**: there must be **at least two admins on the new board** before any old admin is removed.
5. **Remove the old board's accounts** (*Users → Remove*), last of all. Their content stays on the site. If someone stays on to help, change them to **Editor** instead.

---

## Starting the new season

*Admin → Seasons → New season* (admins only):

1. **Name and dates**: use the academic year, e.g. `2027/28`.
2. **Copy structure (optional)**: copy last season's **committees** and/or **academy sessions** as a starting point. Only the structure is copied: no events, people, photos or numbers.
3. **Go live**: tick *Make it the current season now* when you're ready for visitors to see it.

Then, in the new season:

- **Team**: add the new board members (*Team → Add board member*). Update committee descriptions and "who should join".
- **Academy**: edit sessions if the program changed.
- **Find a team**: the board opens automatically for the new season. Old posts belong to the old season.
- **Seasons → Numbers & details**: fill in impact numbers as the season goes.
- **About page facts**: check the EF Hult Prize numbers, the five rounds and the recent winners against hultprize.org. The page text is in *Admin → Pages → About the EF Hult Prize*; the numbers band and the rounds are in the site code (`src/lib/i18n/dictionaries`), so ask whoever maintains the code.

The previous season stays reachable from **Seasons** in the site menu, with its events, team and numbers.

---

## Accounts and services the club owns

Keep a private list (not on the website) of who holds these, and transfer them at handover:

| Service | What it's for | What to transfer |
|---|---|---|
| **Supabase** (supabase.com) | Database, logins, photos | Invite the new tech lead to the Supabase organization as Owner; remove the old one afterwards. |
| **Vercel** (vercel.com) | Hosts the website | Add the new tech lead to the Vercel team/project; remove the old one afterwards. |
| **Domain** (if the club has one) | The web address | Make sure the renewal date and the registrar login are with the new board. |
| **Resend** (if set up) | Sends invite and notification emails | Transfer the account or create a new API key and update it in Vercel. |
| **Umami** (if set up) | Visitor statistics | Add the new board to the team. |
| **GitHub** (if the code is there) | The website's source code | Add the new tech lead as an owner. |

The website admin accounts (section above) are separate from these. Most of the board only ever needs a website admin or editor account.

---

## If something goes wrong

- **Nobody can log in as admin**: someone with access to the Supabase dashboard can fix it. In *Table Editor → profiles*, set a trusted person's `role` to `admin`.
- **Something was deleted by mistake**: *Admin → Trash → Restore* within 30 days. After that, use the latest backup ZIP.
- **The site shows old content after an edit**: wait a minute and refresh. Public pages refresh themselves automatically after every save.

For developers, the technical details are in the repository's `README.md`.
