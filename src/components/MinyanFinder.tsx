"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { ExternalLink, LocateFixed, Plus, Search, X } from "lucide-react";
import { godavenSearchUrl, ShulResult, ShulSearchResponse } from "@/lib/shuls";
import {
  formatRuleSentence,
  PrayerBlockConfig,
  ZMAN_LABELS,
  ZmanAnchor,
} from "@/lib/zmanim";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const FIELD = "w-full rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-2 text-sm";

type Draft = Pick<
  PrayerBlockConfig,
  "anchor" | "fixedTime" | "offsetMinutes" | "durationMinutes" | "daysOfWeek"
>;

const STARTERS: Record<string, Draft> = {
  Shacharis: { anchor: "fixed", fixedTime: "", offsetMinutes: 0, durationMinutes: 45, daysOfWeek: [1, 2, 3, 4, 5] },
  Mincha: { anchor: "fixed", fixedTime: "", offsetMinutes: -15, durationMinutes: 20, daysOfWeek: [1, 2, 3, 4, 5] },
  Maariv: { anchor: "fixed", fixedTime: "", offsetMinutes: 0, durationMinutes: 15, daysOfWeek: [0, 1, 2, 3, 4] },
};

function AddMinyanForm({
  shul,
  onAdd,
}: {
  shul: ShulResult;
  onAdd: (minyan: PrayerBlockConfig, tefillah: string) => void;
}) {
  const [tefillah, setTefillah] = useState("Mincha");
  const [draft, setDraft] = useState<Draft>(STARTERS.Mincha);
  const patch = (p: Partial<Draft>) => setDraft((d) => ({ ...d, ...p }));
  const isFixed = draft.anchor === "fixed";
  const ready = draft.daysOfWeek.length > 0 && (!isFixed || Boolean(draft.fixedTime));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    onAdd(
      {
        ...draft,
        id: `minyan-${shul.id}-${Date.now()}`,
        title: `${tefillah} · ${shul.nameEn ?? shul.name}`,
        enabled: true,
        place: {
          name: shul.nameEn ?? shul.name,
          lat: shul.lat,
          lng: shul.lng,
          tz: shul.tz,
        },
      },
      tefillah
    );
    setDraft(STARTERS[tefillah]);
  };

  return (
    <form onSubmit={submit} className="space-y-3 border-t border-zinc-800 pt-3">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <label className="text-xs text-zinc-400 space-y-1">
          <span>Tefillah</span>
          <select
            value={tefillah}
            onChange={(e) => {
              setTefillah(e.target.value);
              setDraft(STARTERS[e.target.value]);
            }}
            className={FIELD}
          >
            {Object.keys(STARTERS).map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label className="text-xs text-zinc-400 space-y-1">
          <span>Set by</span>
          <select
            value={draft.anchor}
            onChange={(e) => patch({ anchor: e.target.value as ZmanAnchor })}
            className={FIELD}
          >
            <option value="fixed">Clock time</option>
            {Object.entries(ZMAN_LABELS)
              .filter(([k]) => k !== "fixed")
              .map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
          </select>
        </label>
        {isFixed ? (
          <label className="text-xs text-zinc-400 space-y-1">
            <span>Time</span>
            <input
              type="time"
              required
              value={draft.fixedTime}
              onChange={(e) => patch({ fixedTime: e.target.value })}
              className={FIELD}
            />
          </label>
        ) : (
          <label className="text-xs text-zinc-400 space-y-1">
            <span>Minutes (− is before)</span>
            <input
              type="number"
              min={-240}
              max={240}
              value={draft.offsetMinutes}
              onChange={(e) => patch({ offsetMinutes: Number(e.target.value) })}
              className={FIELD}
            />
          </label>
        )}
        <label className="text-xs text-zinc-400 space-y-1">
          <span>Block for (min)</span>
          <input
            type="number"
            min={5}
            max={180}
            value={draft.durationMinutes}
            onChange={(e) => patch({ durationMinutes: Number(e.target.value) })}
            className={FIELD}
          />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {DAY_NAMES.map((name, day) => {
          const active = draft.daysOfWeek.includes(day);
          return (
            <button
              key={name}
              type="button"
              aria-pressed={active}
              onClick={() =>
                patch({
                  daysOfWeek: active
                    ? draft.daysOfWeek.filter((d) => d !== day)
                    : [...draft.daysOfWeek, day].sort(),
                })
              }
              className={`text-xs px-2.5 py-1.5 rounded-md border transition ${
                active
                  ? "bg-amber-500/20 border-amber-500/60 text-amber-300"
                  : "bg-zinc-900 border-zinc-800 text-zinc-400"
              }`}
            >
              {name}
            </button>
          );
        })}
        <button
          type="submit"
          disabled={!ready}
          className="ml-auto inline-flex items-center gap-1 text-xs font-semibold px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-zinc-950 transition"
        >
          <Plus className="w-3.5 h-3.5" />
          Block this minyan
        </button>
      </div>
    </form>
  );
}

export function MinyanFinder(props: {
  lat: number;
  lng: number;
  tz: string;
  city: string;
  blocks: PrayerBlockConfig[];
  onAdd: (minyan: PrayerBlockConfig, tefillah: string) => void;
  onRemove: (id: string) => void;
}) {
  const { lat, lng, tz, city, blocks, onAdd, onRemove } = props;
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ShulResult[] | null>(null);
  const [heading, setHeading] = useState("");
  const [status, setStatus] = useState("");
  const [openId, setOpenId] = useState("");
  const [customName, setCustomName] = useState("");
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);

  const load = async (params: Record<string, string>, label: string) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setStatus("Searching…");
    setOpenId("");
    try {
      const res = await fetch(`/api/shuls?${new URLSearchParams(params)}`, {
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`Search failed (${res.status})`);
      const data: ShulSearchResponse = await res.json();
      setResults(data.shuls);
      setHeading(data.near ? `Matches and shuls near ${data.near}` : label);
      setStatus("");
    } catch {
      if (controller.signal.aborted) return;
      setStatus("Search failed. Please try again.");
    }
  };

  // Show options right away for the selected location; debounced for manual coordinates.
  useEffect(() => {
    const timer = setTimeout(
      () => load({ lat: String(lat), lng: String(lng) }, `Shuls near ${city}`),
      300
    );
    return () => clearTimeout(timer);
  }, [lat, lng, city]);

  const nearMe = () => {
    if (!navigator.geolocation) {
      setStatus("Your browser can't share a location. Search by city instead.");
      return;
    }
    setStatus("Finding your location…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        load(
          { lat: coords.latitude.toFixed(4), lng: coords.longitude.toFixed(4) },
          "Shuls near you"
        ),
      () => setStatus("Couldn't get your location. Search by city or address instead.")
    );
  };

  const custom: ShulResult = {
    id: "custom",
    name: customName.trim(),
    lat,
    lng,
    tz,
    address: city,
  };

  return (
    <div className="rounded-xl border border-amber-500/30 bg-zinc-900/60 p-5 space-y-4">
      <div className="space-y-1">
        <h2 className="font-semibold flex items-center gap-2">
          <Search className="w-4 h-4 text-amber-400" />
          Find a Minyan
        </h2>
        <p className="text-xs text-zinc-400">
          Find a shul near you or search anywhere, check its current times, and
          block the minyan you daven with.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (query.trim().length >= 2) load({ q: query.trim() }, `Results for “${query.trim()}”`);
        }}
        className="flex flex-col sm:flex-row gap-2"
      >
        <input
          type="search"
          aria-label="Shul, city or address"
          placeholder="Shul name, city or address"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="flex-1 min-w-0 rounded-lg bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm"
        />
        <div className="flex gap-2">
          <button
            type="submit"
            className="flex-1 text-sm font-medium px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 transition"
          >
            Search
          </button>
          <button
            type="button"
            onClick={nearMe}
            className="flex-1 inline-flex items-center justify-center gap-1.5 whitespace-nowrap text-sm px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition"
          >
            <LocateFixed className="w-4 h-4" />
            Near me
          </button>
        </div>
      </form>

      <p role="status" className="text-xs text-amber-300 empty:hidden">
        {status}
      </p>

      {results && (
        <div className="space-y-2">
          <p className="text-xs text-zinc-400">
            {results.length > 0 ? heading : "No shuls found. Try a nearby city, or add yours below."}
          </p>
          <ul className="space-y-2 max-h-[32rem] overflow-y-auto pr-1">
            {results.map((shul) => {
              const name = shul.nameEn ?? shul.name;
              const added = blocks.filter((b) => b.id.startsWith(`minyan-${shul.id}-`));
              const open = openId === shul.id;
              return (
                <li key={shul.id} className="rounded-lg border border-zinc-800 bg-zinc-950 p-3 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p dir="auto" className="text-sm font-medium">{name}</p>
                      <p className="text-xs text-zinc-400">
                        {[
                          shul.distanceKm !== undefined &&
                            `${(shul.distanceKm * 0.621371).toFixed(1)} mi`,
                          shul.address,
                          shul.denomination,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setOpenId(open ? "" : shul.id)}
                      className="shrink-0 text-xs font-medium px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition"
                    >
                      {open ? "Close" : "Add minyan"}
                    </button>
                  </div>

                  {added.map((b) => (
                    <p key={b.id} className="flex items-center justify-between gap-2 text-xs text-emerald-400">
                      <span>{formatRuleSentence(b)}</span>
                      <button
                        type="button"
                        onClick={() => onRemove(b.id)}
                        aria-label={`Remove ${b.title}`}
                        className="p-1 text-zinc-400 hover:text-red-400"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </p>
                  ))}

                  {open && (
                    <>
                      <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                        <span className="text-zinc-400">Check current times:</span>
                        <a
                          href={godavenSearchUrl(shul.address || name, shul.lat, shul.lng)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-amber-400 hover:underline"
                        >
                          GoDaven <ExternalLink className="w-3 h-3" />
                        </a>
                        {shul.website && (
                          <a
                            href={shul.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-amber-400 hover:underline"
                          >
                            Shul website <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </p>
                      <AddMinyanForm shul={shul} onAdd={onAdd} />
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <details className="text-xs text-zinc-400">
        <summary className="cursor-pointer hover:text-zinc-200">Shul or office minyan not listed?</summary>
        <div className="mt-3 space-y-3">
          <input
            type="text"
            aria-label="Minyan name"
            placeholder={`Minyan name (uses zmanim for ${city})`}
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            className={FIELD}
          />
          {custom.name && <AddMinyanForm shul={custom} onAdd={onAdd} />}
        </div>
      </details>

      <p className="text-[11px] text-zinc-500">
        Shul listings ©{" "}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline">
          OpenStreetMap contributors
        </a>
        . Minyan times change; confirm with the shul.
      </p>
    </div>
  );
}
