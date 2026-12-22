import tzLookup from "@photostructure/tz-lookup";
import { NextRequest, NextResponse } from "next/server";
import shulData from "@/data/shuls.json";
import {
  distanceKm,
  normalizeName,
  Shul,
  ShulResult,
  ShulSearchResponse,
} from "@/lib/shuls";

const SHULS = shulData as Shul[];
const SEARCH_INDEX = SHULS.map((s) =>
  normalizeName(`${s.name} ${s.nameEn ?? ""} ${s.address}`)
);
const LIMIT = 30;
const RADII_KM = [5, 15, 50];

const withTz = (s: Shul): ShulResult => ({ ...s, tz: tzLookup(s.lat, s.lng) });

function findNearby(lat: number, lng: number): ShulResult[] {
  const byDistance = SHULS.map((s) => ({
    shul: s,
    km: distanceKm(lat, lng, s.lat, s.lng),
  }))
    .filter((x) => x.km <= RADII_KM[RADII_KM.length - 1])
    .sort((a, b) => a.km - b.km);

  // Widen the radius only when there is little close by.
  const radius =
    RADII_KM.find((r) => byDistance.filter((x) => x.km <= r).length >= 5) ??
    RADII_KM[RADII_KM.length - 1];

  return byDistance
    .filter((x) => x.km <= radius)
    .slice(0, LIMIT)
    .map((x) => ({ ...withTz(x.shul), distanceKm: Number(x.km.toFixed(2)) }));
}

function findByName(query: string): ShulResult[] {
  const words = normalizeName(query).split(" ").filter(Boolean);
  if (words.length === 0) return [];
  const found: ShulResult[] = [];
  for (let i = 0; i < SHULS.length && found.length < LIMIT; i++) {
    if (words.every((w) => SEARCH_INDEX[i].includes(w))) found.push(withTz(SHULS[i]));
  }
  return found;
}

async function geocode(
  query: string
): Promise<{ lat: number; lng: number; label: string } | null> {
  try {
    const params = new URLSearchParams({ q: query, format: "jsonv2", limit: "1" });
    const res = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
      headers: { "User-Agent": "zman-block/1.0" },
      signal: AbortSignal.timeout(5000),
      next: { revalidate: 86400 * 30 },
    });
    if (!res.ok) return null;
    const [hit] = await res.json();
    if (!hit) return null;
    return { lat: Number(hit.lat), lng: Number(hit.lon), label: hit.display_name };
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const q = (sp.get("q") ?? "").trim().slice(0, 100);
  let body: ShulSearchResponse;

  if (q.length >= 2) {
    const byName = findByName(q);
    const place = await geocode(q);
    const nearby = place ? findNearby(place.lat, place.lng) : [];
    const seen = new Set(byName.map((s) => s.id));
    body = {
      shuls: [...byName, ...nearby.filter((s) => !seen.has(s.id))],
      near: nearby.length > 0 ? place?.label : undefined,
    };
  } else {
    const lat = Number(sp.get("lat") || NaN);
    const lng = Number(sp.get("lng") || NaN);
    if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) {
      return NextResponse.json(
        { error: "Provide q (2+ characters) or a valid lat and lng" },
        { status: 400 }
      );
    }
    body = { shuls: findNearby(lat, lng) };
  }

  return NextResponse.json(body);
}
