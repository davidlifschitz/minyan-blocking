# Zman Block

**Zman Block keeps your davening times free on your work calendar automatically.**

Connect Google, Outlook, or Apple Calendar, pick your location or shul, and set a simple rule for each tefillah, like *"Mincha 15 minutes before shekia, for 20 minutes."* Zman Block updates your calendar every day as sunset changes, so you're always marked busy at the right time.

## Features

- **One-Click Calendar Connect**: Direct subscribe links for Google Calendar, Outlook (Office 365 / Work & Outlook.com Personal), Apple Calendar (`webcal://`), plus a copyable raw `.ics` URL.
- **Per-Tefillah Rule Editor**: Configure Shacharis, Mincha, Maariv, or custom tefillos anchored to any zman (Alos, Netz, Chatzos, Plag, Shekia, Tzeis, etc.) or a fixed clock time, with before/after offsets, duration, weekday selection, and plain-English rule summaries.
- **Rolling Daily `.ics` Feeds (`/api/calendar.ics`)**: Computed on every request for a rolling window (`today - 7` to `today + 60` days) with `REFRESH-INTERVAL;VALUE=DURATION:PT6H`, `X-PUBLISHED-TTL:PT6H`, `TRANSP:OPAQUE`, `X-MICROSOFT-CDO-BUSYSTATUS:BUSY`, stable UIDs, and automatic Shabbos/Yom Tov skipping for weekday-only rules via `@hebcal/core`.
- **Shul Mode (`/shul`, `/s/[c]`, `/api/shul.ics?c=...`)**: Gabbaim publish minyan times once into a stateless, base64url-encoded shareable link—zero database or environment variables required. Members can subscribe directly or merge a shul into their personal feed.

## Deploy to Vercel

1. Go to [vercel.com/new](https://vercel.com/new).
2. Import `davidlifschitz/minyan-blocking`.
3. Click **Deploy** (zero environment variables required).

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Minyan finder

`GET /api/shuls?lat=..&lng=..` or `?q=<shul, city or address>` searches a bundled snapshot of
shuls from OpenStreetMap (© OpenStreetMap contributors, ODbL). City and address lookups use Nominatim.
Refresh the snapshot with `node scripts/build-shuls.mjs`.

Minyan times are entered by the user. GoDaven is linked, not imported: its terms prohibit copying or
redisplaying its data without permission.
