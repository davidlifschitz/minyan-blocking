import { Minhag, PrayerBlockConfig } from "./zmanim";

export interface ShulConfig {
  name: string;
  city: string;
  lat: number;
  lng: number;
  tz: string;
  minhag: Minhag;
  blocks: PrayerBlockConfig[];
}

function toBase64Url(str: string): string {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(str, "utf8")
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
  }
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromBase64Url(encoded: string): string {
  const base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
  const pad = base64.length % 4 === 0 ? "" : "=".repeat(4 - (base64.length % 4));
  const padded = base64 + pad;

  if (typeof Buffer !== "undefined") {
    return Buffer.from(padded, "base64").toString("utf8");
  }
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeShulConfig(config: ShulConfig): string {
  return toBase64Url(JSON.stringify(config));
}

export function decodeShulConfig(encoded: string): ShulConfig | null {
  if (!encoded || encoded.length > 16_000) return null;
  try {
    const raw = fromBase64Url(encoded.trim());
    const parsed = JSON.parse(raw) as Partial<ShulConfig>;
    if (
      !parsed ||
      typeof parsed.name !== "string" ||
      !Number.isFinite(Number(parsed.lat)) ||
      !Number.isFinite(Number(parsed.lng)) ||
      typeof parsed.tz !== "string" ||
      !Array.isArray(parsed.blocks)
    ) {
      return null;
    }

    const minhag: Minhag =
      parsed.minhag === "mga" || parsed.minhag === "baal_hatanya"
        ? parsed.minhag
        : "gra";

    return {
      name: parsed.name.trim() || "Shul Minyan Schedule",
      city: typeof parsed.city === "string" ? parsed.city : "",
      lat: Number(parsed.lat),
      lng: Number(parsed.lng),
      tz: parsed.tz || "America/New_York",
      minhag,
      blocks: parsed.blocks,
    };
  } catch {
    return null;
  }
}

export function extractShulCode(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const sMatch = /\/s\/([A-Za-z0-9_-]+)/.exec(trimmed);
  if (sMatch?.[1]) return sMatch[1];

  const cMatch = /[?&]c=([A-Za-z0-9_-]+)/.exec(trimmed);
  if (cMatch?.[1]) return cMatch[1];

  if (/^[A-Za-z0-9_-]{12,}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}
