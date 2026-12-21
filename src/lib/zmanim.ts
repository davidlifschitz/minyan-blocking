import { GeoLocation, Zmanim } from "@hebcal/core";

export type Minhag = "gra" | "mga" | "baal_hatanya";

export type ZmanAnchor =
  | "sunrise"
  | "sofZmanShma"
  | "sofZmanTfilla"
  | "minchaGedola"
  | "minchaKetana"
  | "plagHaMincha"
  | "sunset"
  | "tzeit"
  | "tzeit72";

export interface PrayerBlockConfig {
  id: string;
  title: string;
  anchor: ZmanAnchor;
  offsetMinutes: number;
  durationMinutes: number;
  daysOfWeek: number[]; // 0 = Sun ... 6 = Sat
  enabled: boolean;
}

export interface CalendarEventItem {
  uid: string;
  title: string;
  description: string;
  start: Date;
  end: Date;
  location?: string;
}

export const CITY_PRESETS = [
  { name: "New York, NY", lat: 40.7128, lng: -74.006, tz: "America/New_York" },
  { name: "Lakewood, NJ", lat: 40.0979, lng: -74.2176, tz: "America/New_York" },
  { name: "Teaneck, NJ", lat: 40.8976, lng: -74.016, tz: "America/New_York" },
  { name: "Monsey, NY", lat: 41.1112, lng: -74.0685, tz: "America/New_York" },
  { name: "Miami, FL", lat: 25.7617, lng: -80.1918, tz: "America/New_York" },
  { name: "Chicago, IL", lat: 41.8781, lng: -87.6298, tz: "America/Chicago" },
  { name: "Los Angeles, CA", lat: 34.0522, lng: -118.2437, tz: "America/Los_Angeles" },
  { name: "Jerusalem, IL", lat: 31.7683, lng: 35.2137, tz: "Asia/Jerusalem" },
  { name: "London, UK", lat: 51.5074, lng: -0.1278, tz: "Europe/London" },
] as const;

export const ZMAN_LABELS: Record<ZmanAnchor, string> = {
  sunrise: "Netz HaChamah (Sunrise)",
  sofZmanShma: "Sof Zman Krias Shema",
  sofZmanTfilla: "Sof Zman Tefillah",
  minchaGedola: "Mincha Gedolah",
  minchaKetana: "Mincha Ketanah",
  plagHaMincha: "Plag HaMincha",
  sunset: "Shkiah (Sunset)",
  tzeit: "Tzeis HaKochavim (8.5°)",
  tzeit72: "Tzeis (72 min)",
};

export const DEFAULT_BLOCKS: PrayerBlockConfig[] = [
  {
    id: "mincha",
    title: "Mincha (Busy)",
    anchor: "plagHaMincha",
    offsetMinutes: 0,
    durationMinutes: 20,
    daysOfWeek: [1, 2, 3, 4, 5],
    enabled: true,
  },
  {
    id: "maariv",
    title: "Maariv (Busy)",
    anchor: "tzeit",
    offsetMinutes: 5,
    durationMinutes: 20,
    daysOfWeek: [0, 1, 2, 3, 4],
    enabled: false,
  },
];

function computeMgaPlag(zmanim: Zmanim): Date {
  const sunrise = zmanim.sunrise();
  const sunset = zmanim.sunset();
  const alot72 = new Date(sunrise.getTime() - 72 * 60_000);
  const tzeit72 = new Date(sunset.getTime() + 72 * 60_000);
  const shaahZmanitMs = (tzeit72.getTime() - alot72.getTime()) / 12;
  return new Date(alot72.getTime() + 10.75 * shaahZmanitMs);
}

export function getZmanTime(
  zmanim: Zmanim,
  anchor: ZmanAnchor,
  minhag: Minhag
): Date {
  switch (anchor) {
    case "sunrise":
      return zmanim.sunrise();
    case "sofZmanShma":
      return minhag === "mga" ? zmanim.sofZmanShmaMGA() : zmanim.sofZmanShma();
    case "sofZmanTfilla":
      return minhag === "mga"
        ? zmanim.sofZmanTfillaMGA()
        : zmanim.sofZmanTfilla();
    case "minchaGedola":
      return minhag === "mga"
        ? zmanim.minchaGedolaMGA()
        : zmanim.minchaGedola();
    case "minchaKetana":
      return minhag === "mga"
        ? zmanim.minchaKetanaMGA()
        : zmanim.minchaKetana();
    case "plagHaMincha":
      if (minhag === "baal_hatanya") {
        return zmanim.plagHaminchaBaalHatanya();
      }
      if (minhag === "mga") {
        return computeMgaPlag(zmanim);
      }
      return zmanim.plagHaMincha();
    case "sunset":
      return zmanim.sunset();
    case "tzeit":
      return zmanim.tzeit(8.5);
    case "tzeit72":
      return zmanim.tzeit(8.5)
        ? new Date(zmanim.sunset().getTime() + 72 * 60_000)
        : zmanim.sunset();
  }
}

export function generateZmanimEvents(params: {
  lat: number;
  lng: number;
  tz: string;
  city: string;
  minhag: Minhag;
  blocks: PrayerBlockConfig[];
  days: number;
}): CalendarEventItem[] {
  const { lat, lng, tz, city, minhag, blocks, days } = params;
  const gloc = new GeoLocation(city || "Custom", lat, lng, 0, tz);
  const events: CalendarEventItem[] = [];

  const today = new Date();
  const baseDate = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())
  );

  const activeBlocks = blocks.filter((b) => b.enabled);

  for (let i = 0; i < days; i++) {
    const dayDate = new Date(baseDate.getTime() + i * 86_400_000);
    const dayOfWeek = dayDate.getUTCDay();
    const zmanim = new Zmanim(gloc, dayDate, false);
    const dateKey = dayDate.toISOString().slice(0, 10);

    for (const block of activeBlocks) {
      if (!block.daysOfWeek.includes(dayOfWeek)) continue;

      const anchorTime = getZmanTime(zmanim, block.anchor, minhag);
      if (!anchorTime || Number.isNaN(anchorTime.getTime())) continue;

      const start = new Date(
        anchorTime.getTime() + block.offsetMinutes * 60_000
      );
      const end = new Date(start.getTime() + block.durationMinutes * 60_000);

      const offsetText =
        block.offsetMinutes === 0
          ? "exact"
          : `${block.offsetMinutes > 0 ? "+" : ""}${block.offsetMinutes} min`;

      events.push({
        uid: `${dateKey}-${block.id}-${minhag}@minyan-blocking`,
        title: block.title,
        description: `Auto-blocked via Minyan Blocking.\\nAnchor: ${ZMAN_LABELS[block.anchor]} (${minhag.toUpperCase()}, ${offsetText})\\nLocation: ${city}`,
        start,
        end,
        location: city,
      });
    }
  }

  return events;
}
