# Minyan Blocking

Auto-adjusting calendar blocker for davening. Generates a dynamic `.ics` subscription feed compatible with **Google Calendar**, **Apple Calendar (iCal)**, and **Outlook**, automatically adjusting for timezone, seasonal zmanim, minhag, and optional local shul RSS feeds.

## Features

- **Dynamic `.ics` feed (`/api/calendar.ics`)**: Marks events as `TRANSP:OPAQUE` and `X-MICROSOFT-CDO-BUSYSTATUS:BUSY`.
- **Zmanim & Minhag support**: Powered by `@hebcal/core` with GRA, Magen Avraham (72 min), and Baal HaTanya calculations.
- **Custom offsets & durations**: Block exact zmanim or offset by minutes (e.g., 15 minutes before Shkiah).
- **Local Shul RSS integration**: Optionally merge a shul's RSS feed into your calendar subscription.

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
