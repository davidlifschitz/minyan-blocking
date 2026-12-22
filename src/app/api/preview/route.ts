import { NextRequest, NextResponse } from "next/server";
import { decodeShulConfig } from "@/lib/encoding";
import {
  DEFAULT_BLOCKS,
  generateZmanimEvents,
  Minhag,
  PrayerBlockConfig,
} from "@/lib/zmanim";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const lat = Number(body.lat ?? 40.7128);
    const lng = Number(body.lng ?? -74.006);
    const tz = String(body.tz || "America/New_York");
    const city = String(body.city || "New York, NY");
    const minhag = (body.minhag as Minhag) || "gra";
    const blocks: PrayerBlockConfig[] = Array.isArray(body.blocks)
      ? body.blocks
      : DEFAULT_BLOCKS;
    const shulCode = typeof body.shul === "string" ? body.shul : "";

    const personalEvents = generateZmanimEvents({
      lat,
      lng,
      tz,
      city,
      minhag,
      blocks,
      pastDays: 0,
      days: 7,
      uidPrefix: "zb",
    });

    const shulConfig = shulCode ? decodeShulConfig(shulCode) : null;
    const shulEvents = shulConfig
      ? generateZmanimEvents({
          lat: shulConfig.lat,
          lng: shulConfig.lng,
          tz: shulConfig.tz,
          city: shulConfig.name,
          minhag: shulConfig.minhag,
          blocks: shulConfig.blocks,
          pastDays: 0,
          days: 7,
          uidPrefix: "shul",
        })
      : [];

    const combined = [...personalEvents, ...shulEvents].sort(
      (a, b) => a.start.getTime() - b.start.getTime()
    );

    return NextResponse.json({
      events: combined.map((e) => ({
        uid: e.uid,
        title: e.title,
        start: e.start.toISOString(),
        end: e.end.toISOString(),
      })),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to compute zmanim preview" },
      { status: 400 }
    );
  }
}
