import { flags, GeoLocation, HebrewCalendar, Zmanim } from "@hebcal/core";

export type Minhag = "gra" | "mga" | "baal_hatanya";

export type ZmanAnchor =
  | "alotHaShachar"
  | "sunrise"
  | "sofZmanShma"
  | "sofZmanTfilla"
  | "chatzot"
  | "minchaGedola"
  | "minchaKetana"
  | "plagHaMincha"
  | "sunset"
  | "tzeit"
  | "tzeit72"
  | "fixed";

/** A specific shul a rule belongs to; its zmanim and timezone win over the user's. */
export interface BlockPlace {
  name: string;
  lat: number;
  lng: number;
  tz: string;
}

export interface PrayerBlockConfig {
  id: string;
  title: string;
  anchor: ZmanAnchor;
  offsetMinutes: number;
  durationMinutes: number;
  daysOfWeek: number[]; // 0 = Sun ... 6 = Sat
  enabled: boolean;
  fixedTime?: string; // "HH:MM" (24h local time) when anchor === "fixed"
  skipYomTov?: boolean; // defaults to true for weekday-only rules
  place?: BlockPlace;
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
  {
    name: "Los Angeles, CA",
    lat: 34.0522,
    lng: -118.2437,
    tz: "America/Los_Angeles",
  },
  { name: "Jerusalem, IL", lat: 31.7683, lng: 35.2137, tz: "Asia/Jerusalem" },
  { name: "London, UK", lat: 51.5074, lng: -0.1278, tz: "Europe/London" },
] as const;

export const ZMAN_LABELS: Record<ZmanAnchor, string> = {
  alotHaShachar: "Alos HaShachar (Dawn)",
  sunrise: "Netz HaChamah (Sunrise)",
  sofZmanShma: "Sof Zman Krias Shema",
  sofZmanTfilla: "Sof Zman Tefillah",
  chatzot: "Chatzos (Midday)",
  minchaGedola: "Mincha Gedolah",
  minchaKetana: "Mincha Ketanah",
  plagHaMincha: "Plag HaMincha",
  sunset: "Shekia (Sunset)",
  tzeit: "Tzeis HaKochavim (8.5°)",
  tzeit72: "Tzeis (72 min)",
  fixed: "Fixed clock time",
};

export const ZMAN_SHORT_LABELS: Record<ZmanAnchor, string> = {
  alotHaShachar: "alos",
  sunrise: "netz",
  sofZmanShma: "sof zman shema",
  sofZmanTfilla: "sof zman tefillah",
  chatzot: "chatzos",
  minchaGedola: "mincha gedolah",
  minchaKetana: "mincha ketanah",
  plagHaMincha: "plag",
  sunset: "shekia",
  tzeit: "tzeis",
  tzeit72: "tzeis (72 min)",
  fixed: "fixed time",
};

export const DEFAULT_BLOCKS: PrayerBlockConfig[] = [
  {
    id: "shacharis",
    title: "Shacharis",
    anchor: "fixed",
    fixedTime: "07:30",
    offsetMinutes: 0,
    durationMinutes: 45,
    daysOfWeek: [1, 2, 3, 4, 5],
    enabled: false,
  },
  {
    id: "mincha",
    title: "Mincha",
    anchor: "sunset",
    offsetMinutes: -15,
    durationMinutes: 20,
    daysOfWeek: [1, 2, 3, 4, 5],
    enabled: true,
  },
  {
    id: "maariv",
    title: "Maariv",
    anchor: "tzeit",
    offsetMinutes: 5,
    durationMinutes: 15,
    daysOfWeek: [0, 1, 2, 3, 4],
    enabled: false,
  },
];

export const DEFAULT_SHUL_BLOCKS: PrayerBlockConfig[] = [
  {
    id: "shacharis-1",
    title: "Shacharis",
    anchor: "fixed",
    fixedTime: "07:00",
    offsetMinutes: 0,
    durationMinutes: 45,
    daysOfWeek: [1, 2, 3, 4, 5],
    enabled: true,
  },
  {
    id: "mincha-bizman",
    title: "Mincha",
    anchor: "sunset",
    offsetMinutes: -15,
    durationMinutes: 20,
    daysOfWeek: [0, 1, 2, 3, 4],
    enabled: true,
  },
  {
    id: "maariv-bizman",
    title: "Maariv",
    anchor: "tzeit",
    offsetMinutes: 0,
    durationMinutes: 15,
    daysOfWeek: [0, 1, 2, 3, 4],
    enabled: true,
  },
];

function formatClockTime(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return hhmm;
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
}

export function formatRuleSentence(block: PrayerBlockConfig): string {
  const name = block.title.trim() || "Tefillah";
  const dur = `${block.durationMinutes} minute${block.durationMinutes === 1 ? "" : "s"}`;

  if (block.anchor === "fixed") {
    const t = formatClockTime(block.fixedTime || "07:30");
    return `${name} at ${t}, for ${dur}`;
  }

  const zmanName = ZMAN_SHORT_LABELS[block.anchor] || block.anchor;
  if (block.offsetMinutes === 0) {
    return `${name} at ${zmanName}, for ${dur}`;
  }

  const abs = Math.abs(block.offsetMinutes);
  const dir = block.offsetMinutes < 0 ? "before" : "after";
  return `${name} ${abs} minute${abs === 1 ? "" : "s"} ${dir} ${zmanName}, for ${dur}`;
}

function computeOffsetPlag(zmanim: Zmanim, marginMinutes: number): Date {
  const sunrise = zmanim.sunrise();
  const sunset = zmanim.sunset();
  const start = new Date(sunrise.getTime() - marginMinutes * 60_000);
  const end = new Date(sunset.getTime() + marginMinutes * 60_000);
  const shaahZmanitMs = (end.getTime() - start.getTime()) / 12;
  return new Date(start.getTime() + 10.75 * shaahZmanitMs);
}

function resolveFixedLocalTime(
  year: number,
  month: number,
  day: number,
  hhmm: string,
  tz: string
): Date | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return null;
  const targetH = Number(match[1]);
  const targetM = Number(match[2]);
  if (targetH < 0 || targetH > 23 || targetM < 0 || targetM > 59) return null;

  const targetUtcAsLocal = Date.UTC(year, month - 1, day, targetH, targetM, 0);
  let guess = targetUtcAsLocal;

  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  for (let i = 0; i < 2; i++) {
    const parts = fmt.formatToParts(new Date(guess));
    const get = (type: string) =>
      Number(parts.find((p) => p.type === type)?.value ?? 0);
    const seenAsUtc = Date.UTC(
      get("year"),
      get("month") - 1,
      get("day"),
      get("hour") === 24 ? 0 : get("hour"),
      get("minute"),
      0
    );
    const diff = targetUtcAsLocal - seenAsUtc;
    if (diff === 0) break;
    guess += diff;
  }

  return new Date(guess);
}

export function getZmanTime(
  zmanim: Zmanim,
  anchor: Exclude<ZmanAnchor, "fixed">,
  minhag: Minhag
): Date {
  switch (anchor) {
    case "alotHaShachar":
      return zmanim.alotHaShachar();
    case "sunrise":
      return zmanim.sunrise();
    case "sofZmanShma":
      return minhag === "mga" ? zmanim.sofZmanShmaMGA() : zmanim.sofZmanShma();
    case "sofZmanTfilla":
      return minhag === "mga"
        ? zmanim.sofZmanTfillaMGA()
        : zmanim.sofZmanTfilla();
    case "chatzot":
      return zmanim.chatzot();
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
        return computeOffsetPlag(zmanim, 4);
      }
      if (minhag === "mga") {
        return computeOffsetPlag(zmanim, 72);
      }
      return zmanim.plagHaMincha();
    case "sunset":
      return zmanim.sunset();
    case "tzeit":
      return zmanim.tzeit(8.5);
    case "tzeit72":
      return new Date(zmanim.sunset().getTime() + 72 * 60_000);
  }
}

function isValidPlace(place: BlockPlace | undefined): place is BlockPlace {
  if (
    !place ||
    typeof place.name !== "string" ||
    typeof place.lat !== "number" ||
    typeof place.lng !== "number" ||
    !(Math.abs(place.lat) <= 90 && Math.abs(place.lng) <= 180)
  ) {
    return false;
  }
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: place.tz });
    return Boolean(place.tz);
  } catch {
    return false;
  }
}

function getYomTovDateKeys(start: Date, end: Date, tz: string): Set<string> {
  const il = tz === "Asia/Jerusalem";
  const calEvents = HebrewCalendar.calendar({
    start,
    end,
    il,
    noModern: true,
    noMinorFast: true,
    noSpecialShabbat: true,
    noRoshChodesh: true,
  });

  const keys = new Set<string>();
  for (const ev of calEvents) {
    if ((ev.getFlags() & flags.CHAG) !== 0) {
      const g = ev.getDate().greg();
      const key = `${g.getFullYear()}-${String(g.getMonth() + 1).padStart(
        2,
        "0"
      )}-${String(g.getDate()).padStart(2, "0")}`;
      keys.add(key);
    }
  }
  return keys;
}

export function generateZmanimEvents(params: {
  lat: number;
  lng: number;
  tz: string;
  city: string;
  minhag: Minhag;
  blocks: PrayerBlockConfig[];
  days?: number;
  pastDays?: number;
  uidPrefix?: string;
}): CalendarEventItem[] {
  const {
    lat,
    lng,
    tz,
    city,
    minhag,
    blocks,
    days = 60,
    pastDays = 7,
    uidPrefix = "zb",
  } = params;

  const gloc = new GeoLocation(city || "Custom", lat, lng, 0, tz);
  const events: CalendarEventItem[] = [];

  // "Today" in the user's timezone, represented as a UTC-midnight date key.
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const part = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const baseDate = new Date(Date.UTC(part("year"), part("month") - 1, part("day")));

  const startDate = new Date(baseDate.getTime() - pastDays * 86_400_000);
  const endDate = new Date(baseDate.getTime() + days * 86_400_000);
  const yomTovKeys = getYomTovDateKeys(startDate, endDate, tz);

  const activeBlocks = blocks.filter((b) => b.enabled && !isValidPlace(b.place));

  // Rules tied to a shul are computed at that shul's location and timezone.
  for (const { place, ...block } of blocks) {
    if (!block.enabled || !isValidPlace(place)) continue;
    events.push(
      ...generateZmanimEvents({
        ...params,
        lat: place.lat,
        lng: place.lng,
        tz: place.tz,
        city: place.name,
        blocks: [block],
      })
    );
  }

  for (let i = -pastDays; i < days; i++) {
    const dayDate = new Date(baseDate.getTime() + i * 86_400_000);
    const dayOfWeek = dayDate.getUTCDay();
    const dateKey = dayDate.toISOString().slice(0, 10);
    // hebcal reads local Y/M/D fields, so build a local-noon Date for the same calendar day.
    const zmanim = new Zmanim(
      gloc,
      new Date(dayDate.getUTCFullYear(), dayDate.getUTCMonth(), dayDate.getUTCDate(), 12),
      false
    );
    const isYomTov = yomTovKeys.has(dateKey);

    for (const block of activeBlocks) {
      if (!block.daysOfWeek.includes(dayOfWeek)) continue;

      const isWeekdayOnly = !block.daysOfWeek.includes(6);
      const shouldSkipYomTov =
        block.skipYomTov !== undefined ? block.skipYomTov : isWeekdayOnly;
      if (shouldSkipYomTov && isYomTov) continue;

      let start: Date | null = null;
      if (block.anchor === "fixed") {
        start = resolveFixedLocalTime(
          dayDate.getUTCFullYear(),
          dayDate.getUTCMonth() + 1,
          dayDate.getUTCDate(),
          block.fixedTime || "07:30",
          tz
        );
      } else {
        const anchorTime = getZmanTime(zmanim, block.anchor, minhag);
        if (anchorTime && !Number.isNaN(anchorTime.getTime())) {
          start = new Date(
            anchorTime.getTime() + block.offsetMinutes * 60_000
          );
        }
      }

      if (!start || Number.isNaN(start.getTime())) continue;

      const end = new Date(start.getTime() + block.durationMinutes * 60_000);
      const sentence = formatRuleSentence(block);

      events.push({
        uid: `${dateKey}-${uidPrefix}-${block.id}@zmanblock`,
        title: block.title,
        description: `Zman Block: ${sentence}\nLocation: ${city}\nMinhag: ${minhag.toUpperCase()}`,
        start,
        end,
        location: city,
      });
    }
  }

  return events;
}
