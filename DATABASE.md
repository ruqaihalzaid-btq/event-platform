# Event Platform – Database

My app remembers **local events: what, where, when**.
Everything lives in one table in Supabase, so any device can reach it.

- **Supabase project:** `e-commerce-app-db` (the `events` table sits next to an existing `orders` table, which I did not touch)
- **Table name:** `events`
- **One row =** one event

## Columns

| Column | Type | Required? | Why it's there |
|---|---|---|---|
| `id` | number (fills itself in) | yes | A unique number for every event, so each row can be found on its own. |
| `created_at` | date + time (fills itself in with "now") | yes | When I added the event to the database. |
| `title` | text | yes | The name of the event, e.g. "Startup Meetup". |
| `category` | text | no | The kind of event (Business, Photography, Tech…). I'll **filter** by it. |
| `area` | text | yes | The area in Kuwait (Salmiya, Kuwait City…). I'll **filter** by it. |
| `venue` | text | no | The exact place inside the area. |
| `event_date` | date | yes | The day the event happens. I'll **sort and filter** by it. |
| `start_time` | time | no | What time it starts. |
| `price_kd` | number (3 decimals, KD) | no, starts at 0 | The ticket price in Kuwaiti dinars. A number, not text, so I can compare prices. |
| `is_free` | true/false | yes, starts as true | A quick yes/no: is it free? |
| `description` | text | no | A short note about the event. |
| `image_url` | text (a link) | no | A link to the event's cover photo. Must start with `https://`, up to 500 characters. Added later for the website. |
| `going_count` | number | yes, starts at 0 | How many people pressed "I'm going". Never below 0. Only the RSVP function can change it. |

Row Level Security is on, so nobody can read or change the table from the
internet until I add a rule for it (later this week, with the website).

## My 3 rows

Events I'd actually go to this week:

| id | title | category | area | venue | event_date | start_time | price_kd | is_free |
|---|---|---|---|---|---|---|---|---|
| 1 | Startup Meetup | Business | Salmiya | Marina Mall | 2026-12-15 | 19:00 | 0.000 | true |
| 2 | Photography Walk | Photography | Kuwait City | Kuwait Towers | 2026-12-16 | 16:30 | 0.000 | true |
| 3 | AI Workshop | Tech | Kuwait City | CODED | 2026-12-17 | 18:00 | 5.000 | false |

`id` and `created_at` filled themselves in.

## My 2 questions

### 1. "Which events are in Kuwait City?" (only one area)

```sql
select id, title, area, venue, event_date
from events
where area = 'Kuwait City'
order by event_date;
```

**Claude's answer:** 2 events.
- Photography Walk at Kuwait Towers, 16 Dec 2026
- AI Workshop at CODED, 17 Dec 2026

### 2. "What's on after 15 December, sorted by date?" (everything after a date)

```sql
select id, title, area, event_date, start_time
from events
where event_date > '2026-12-15'
order by event_date;
```

**Claude's answer:** 2 events, earliest first.
- Photography Walk, 16 Dec 2026 at 16:30 (Kuwait City)
- AI Workshop, 17 Dec 2026 at 18:00 (Kuwait City)

Both answers match what the Table Editor shows.

## The SQL in simple words

- **CREATE TABLE** made the empty `events` table with its columns.
- **INSERT** added my 3 events as rows.
- **SELECT** asked questions and read rows back without changing anything.

## Showing the events on the website

The page at https://event-platform-rho-eight.vercel.app reads the `events`
table straight from Supabase every time it opens.

- I added one rule (a "policy") to the table: **anyone can read events**.
  Nobody can add, change or delete events from the website.
- The page uses the project's **publishable key**. That key is made to sit in a
  web page; the rule above is what limits it to reading.

## Adding events from the website

The page now has an **Add an event** form. It saves a new row in `events`.

- New rule: **anyone can add an event**. Still nobody can edit or delete
  events from the website. Only I can, in Supabase.
- The website can only fill in: title, category, area, venue, event_date,
  start_time, price_kd, is_free, description. `id` and `created_at` stay automatic.
- Safety limits on the table (checked by the database, not just the form):
  - title: 1–120 characters, area: 1–60 characters (both required)
  - category up to 40, venue up to 120, description up to 500 characters
  - price_kd between 0 and 1000 KD
- The form sets `is_free` to true when the price is 0 or empty.

## Website pages

- `index.html`: the home page. Coloured header, search, filters, sort, the
  event list and the "Add an event" form.
- `event.html?id=…`: one event's own page, with all its details, a map of
  the venue and an "Open in Google Maps" button.
- `common.js`: the bits both pages share (Supabase address and public key,
  date formatting, the Google Maps link).

No new columns were needed: the Maps link is built from `venue` + `area`.

## Cover photos

I added a new column, `image_url`, so every event can have a cover photo.

- The photo itself isn't stored in the database, only a **link** to it.
- My 3 events use free photos from Unsplash (Unsplash's licence allows this):
  - Startup Meetup: people chatting at an indoor event
  - Photography Walk: Kuwait Towers
  - AI Workshop: two people coding together
- The **Add an event** form has a "Cover photo link" box. Leave it empty and
  the event gets a coloured cover with an emoji for its category.
- The photo shows on each event card and behind the title on the event's page.

## RSVP ("I'm going")

Every event has an **✋ I'm going** button, on its card and on its own page.

- New column `going_count` counts how many people said they're going.
- The website **can't** change that number directly. It can only call one
  database function, `rsvp_event(event_id, going)`:
  - `going = true`: adds 1
  - `going = false`: takes 1 away (never below 0)
- The visitor's browser remembers that they RSVP'd, so the button turns into
  **✓ You're going**, and a second click cancels.
- There's no login, so this is a simple counter: someone could RSVP again
  from another browser. Good enough for a practice project. Real names or
  stopping duplicates would need a login and an `rsvps` table.

## Share button

Every event card and event page has a **🔗 Share** button. On a phone it
opens the phone's share menu. On a computer it copies the event's link.
The event page also has a **Share on WhatsApp** button. No database changes:
the link is just `event.html?id=` plus the event's `id`.

## Look and feel

- The **Bella Roog BTQ** logo sits at the top left of every page (and is the
  browser-tab icon). Clicking it goes back to the home page.
- A **🌙 Dark mode / ☀️ Light mode** button sits at the top right. The first
  time, the site follows the device's setting; after a click, the browser
  remembers the choice. No database changes.
