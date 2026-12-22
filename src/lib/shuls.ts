export interface Shul {
  id: string;
  name: string;
  nameEn?: string;
  lat: number;
  lng: number;
  address: string;
  denomination?: string;
  website?: string;
}

export interface ShulResult extends Shul {
  tz: string;
  distanceKm?: number;
}

export interface ShulSearchResponse {
  shuls: ShulResult[];
  /** Resolved place the distances are measured from, if any. */
  near?: string;
}

export function distanceKm(
  aLat: number,
  aLng: number,
  bLat: number,
  bLng: number
): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((bLat - aLat) * rad) / 2) ** 2 +
    Math.cos(aLat * rad) *
      Math.cos(bLat * rad) *
      Math.sin(((bLng - aLng) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function normalizeName(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-֑ͯ-ׇ]/g, "")
    .toLowerCase()
    .replace(/['’"״׳.]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function godavenSearchUrl(place: string, lat: number, lng: number): string {
  const params = new URLSearchParams({
    mode: "location",
    address: place,
    lat: String(lat),
    lng: String(lng),
  });
  return `https://www.godaven.com/search?${params}`;
}
