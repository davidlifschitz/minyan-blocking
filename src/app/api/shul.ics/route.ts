import { NextRequest, NextResponse } from "next/server";
import { decodeShulConfig } from "@/lib/encoding";
import { buildIcsCalendar } from "@/lib/ics";
import { generateZmanimEvents } from "@/lib/zmanim";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("c") || "";
  const config = decodeShulConfig(code);

  if (!config) {
    return NextResponse.json(
      { error: "Invalid or missing shul configuration parameter (c)." },
      { status: 400 }
    );
  }

  const events = generateZmanimEvents({
    lat: config.lat,
    lng: config.lng,
    tz: config.tz,
    city: config.name,
    minhag: config.minhag,
    blocks: config.blocks,
    pastDays: 7,
    days: 60,
    uidPrefix: "shul",
  });

  const ics = buildIcsCalendar({
    calName: `${config.name} — Zman Block`,
    tz: config.tz,
    events,
  });

  return new NextResponse(ics, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="zman-block-shul.ics"',
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
