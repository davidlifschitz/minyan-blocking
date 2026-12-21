import { NextRequest, NextResponse } from "next/server";
import {
  DEFAULT_BLOCKS,
  generateZmanimEvents,
  Minhag,
  PrayerBlockConfig,
} from "@/lib/zmanim";
import { fetchShulRssEvents } from "@/lib/rss";
import { buildIcsCalendar } from "@/lib/ics";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;

  const lat = Number(sp.get("lat") ?? 40.7128);
  const lng = Number(sp.get("lng") ?? -74.006);
  const tz = sp.get("tz") || "America/New_York";
  const city = sp.get("city") || "New York, NY";
  const minhag = (sp.get("minhag") as Minhag) || "gra";
  const days = Math.min(Math.max(Number(sp.get("days") ?? 90), 7), 180);
  const rssUrl = sp.get("rss") || "";

  let blocks: PrayerBlockConfig[] = DEFAULT_BLOCKS;
  const blocksParam = sp.get("blocks");
  if (blocksParam) {
    try {
      const parsed = JSON.parse(blocksParam);
      if (Array.isArray(parsed) && parsed.length > 0) {
        blocks = parsed;
      }
    } catch {
      // Fallback to default blocks if malformed
    }
  }

  const zmanimEvents = generateZmanimEvents({
    lat: Number.isFinite(lat) ? lat : 40.7128,
    lng: Number.isFinite(lng) ? lng : -74.006,
    tz,
    city,
    minhag,
    blocks,
    days,
  });

  const rssEvents = rssUrl ? await fetchShulRssEvents(rssUrl) : [];
  const ics = buildIcsCalendar({
    calName: `Davening Blocks (${city})`,
    tz,
    events: [...zmanimEvents, ...rssEvents],
  });

  return new NextResponse(ics, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="minyan-blocking.ics"',
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
