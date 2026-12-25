import { NextRequest, NextResponse } from "next/server";
import { decodeShulConfig } from "@/lib/encoding";
import { buildIcsCalendar } from "@/lib/ics";
import { fetchShulRssEvents } from "@/lib/rss";
import {
  CalendarEventItem,
  DEFAULT_BLOCKS,
  generateZmanimEvents,
  Minhag,
  PrayerBlockConfig,
} from "@/lib/zmanim";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;

  const lat = Number(sp.get("lat") ?? 40.7128);
  const lng = Number(sp.get("lng") ?? -74.006);
  const tz = sp.get("tz") || "America/New_York";
  const city = sp.get("city") || "New York, NY";
  const minhag = (sp.get("minhag") as Minhag) || "gra";
  const daysRaw = Number(sp.get("days") ?? 60);
  const days = Number.isFinite(daysRaw)
    ? Math.min(Math.max(daysRaw, 7), 180)
    : 60;
  const rssUrl = sp.get("rss") || "";
  const shulCode = sp.get("shul") || sp.get("c") || "";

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

  let zmanimEvents: CalendarEventItem[];
  let shulEvents: CalendarEventItem[];
  const shulConfig = shulCode ? decodeShulConfig(shulCode) : null;
  try {
    zmanimEvents = generateZmanimEvents({
      lat: Number.isFinite(lat) ? lat : 40.7128,
      lng: Number.isFinite(lng) ? lng : -74.006,
      tz,
      city,
      minhag,
      blocks,
      pastDays: 7,
      days,
      uidPrefix: "zb",
    });

    shulEvents = shulConfig
      ? generateZmanimEvents({
          lat: shulConfig.lat,
          lng: shulConfig.lng,
          tz: shulConfig.tz,
          city: shulConfig.name,
          minhag: shulConfig.minhag,
          blocks: shulConfig.blocks,
          pastDays: 7,
          days,
          uidPrefix: "shul",
        })
      : [];
  } catch {
    // Invalid tz or malformed blocks: reject instead of crashing with a 500.
    return NextResponse.json(
      { error: "Invalid calendar parameters (tz, blocks or shul code)." },
      { status: 400 }
    );
  }

  const rssEvents = rssUrl ? await fetchShulRssEvents(rssUrl) : [];

  const calName = shulConfig
    ? `Zman Block (${city} + ${shulConfig.name})`
    : `Zman Block (${city})`;

  const ics = buildIcsCalendar({
    calName,
    tz,
    events: [...zmanimEvents, ...shulEvents, ...rssEvents],
  });

  return new NextResponse(ics, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="zman-block.ics"',
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
