"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Building2,
  Check,
  Clock,
  Copy,
  ExternalLink,
  MapPin,
  Plus,
  Trash2,
} from "lucide-react";
import { encodeShulConfig, ShulConfig } from "@/lib/encoding";
import {
  CITY_PRESETS,
  DEFAULT_SHUL_BLOCKS,
  formatRuleSentence,
  Minhag,
  PrayerBlockConfig,
  ZMAN_LABELS,
  ZmanAnchor,
} from "@/lib/zmanim";

interface PreviewEvent {
  uid: string;
  title: string;
  start: string;
  end: string;
}

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function ShulBuilderPage() {
  const [name, setName] = useState("Congregation Beth Abraham");
  const [city, setCity] = useState("New York, NY");
  const [lat, setLat] = useState(40.7128);
  const [lng, setLng] = useState(-74.006);
  const [tz, setTz] = useState("America/New_York");
  const [minhag, setMinhag] = useState<Minhag>("gra");
  const [blocks, setBlocks] =
    useState<PrayerBlockConfig[]>(DEFAULT_SHUL_BLOCKS);
  const [preview, setPreview] = useState<PreviewEvent[]>([]);
  const [origin, setOrigin] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedFeed, setCopiedFeed] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const encoded = useMemo(() => {
    const config: ShulConfig = {
      name: name.trim() || "Shul Minyan Schedule",
      city,
      lat,
      lng,
      tz,
      minhag,
      blocks,
    };
    return encodeShulConfig(config);
  }, [name, city, lat, lng, tz, minhag, blocks]);

  const memberPath = `/s/${encoded}`;
  const feedPath = `/api/shul.ics?c=${encoded}`;
  const fullMemberUrl = origin ? `${origin}${memberPath}` : memberPath;
  const fullFeedUrl = origin ? `${origin}${feedPath}` : feedPath;

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lat, lng, tz, city: name, minhag, blocks }),
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.events)) setPreview(data.events);
      })
      .catch(() => {});

    return () => controller.abort();
  }, [lat, lng, tz, name, minhag, blocks]);

  const handlePresetChange = (presetName: string) => {
    const found = CITY_PRESETS.find((c) => c.name === presetName);
    if (!found) return;
    setCity(found.name);
    setLat(found.lat);
    setLng(found.lng);
    setTz(found.tz);
  };

  const handleGeolocate = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setLat(Number(pos.coords.latitude.toFixed(4)));
      setLng(Number(pos.coords.longitude.toFixed(4)));
      setTz(Intl.DateTimeFormat().resolvedOptions().timeZone);
      setCity("Custom Location");
    });
  };

  const updateBlock = (id: string, patch: Partial<PrayerBlockConfig>) => {
    setBlocks((prev) =>
      prev.map((b) => (b.id === id ? { ...b, ...patch } : b))
    );
  };

  const toggleDay = (id: string, dayIdx: number) => {
    setBlocks((prev) =>
      prev.map((b) => {
        if (b.id !== id) return b;
        const exists = b.daysOfWeek.includes(dayIdx);
        return {
          ...b,
          daysOfWeek: exists
            ? b.daysOfWeek.filter((d) => d !== dayIdx)
            : [...b.daysOfWeek, dayIdx].sort(),
        };
      })
    );
  };

  const addBlock = () => {
    setBlocks((prev) => [
      ...prev,
      {
        id: `minyan-${Date.now()}`,
        title: "Shacharis",
        anchor: "fixed",
        fixedTime: "08:00",
        offsetMinutes: 0,
        durationMinutes: 45,
        daysOfWeek: [0],
        enabled: true,
      },
    ]);
  };

  const removeBlock = (id: string) => {
    setBlocks((prev) => prev.filter((b) => b.id !== id));
  };

  const copyText = async (text: string, which: "link" | "feed") => {
    try {
      await navigator.clipboard.writeText(text);
      if (which === "link") {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
      } else {
        setCopiedFeed(true);
        setTimeout(() => setCopiedFeed(false), 2000);
      }
    } catch {
      // ignore
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-4 py-10 space-y-8">
      <div className="flex items-center justify-between border-b border-zinc-800/80 pb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Zman Block
        </Link>
        <span className="text-xs font-medium text-amber-400">
          Shul Mode (Stateless)
        </span>
      </div>

      <header className="space-y-2">
        <div className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-amber-400 bg-amber-400/10 px-3 py-1 rounded-full">
          <Building2 className="w-3.5 h-3.5" />
          For Shuls &amp; Gabbaim
        </div>
        <h1 className="text-3xl font-bold tracking-tight">
          Publish Your Shul&apos;s Minyan Schedule
        </h1>
        <p className="text-zinc-400 max-w-2xl text-sm">
          For shuls: publish your minyan times once, and all members get the
          up-to-date schedule on their calendars. Everything is encoded directly
          in the link—no account or database required.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 space-y-6">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold flex items-center gap-2">
                <MapPin className="w-4 h-4 text-amber-400" />
                Shul Details &amp; Location
              </h2>
              <button
                type="button"
                onClick={handleGeolocate}
                className="text-xs px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition"
              >
                Use My Location
              </button>
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Shul Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Congregation Beth Abraham"
                className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  City Preset
                </label>
                <select
                  value={city}
                  onChange={(e) => handlePresetChange(e.target.value)}
                  className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm"
                >
                  {CITY_PRESETS.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                  {!CITY_PRESETS.some((c) => c.name === city) && (
                    <option value={city}>{city}</option>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Minhag
                </label>
                <select
                  value={minhag}
                  onChange={(e) => setMinhag(e.target.value as Minhag)}
                  className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm"
                >
                  <option value="gra">GRA (Vilna Gaon)</option>
                  <option value="mga">Magen Avraham (72 min)</option>
                  <option value="baal_hatanya">Baal HaTanya (Chabad)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Latitude / Longitude
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    step="0.0001"
                    value={lat}
                    onChange={(e) => setLat(Number(e.target.value))}
                    className="w-1/2 rounded-lg bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm"
                  />
                  <input
                    type="number"
                    step="0.0001"
                    value={lng}
                    onChange={(e) => setLng(Number(e.target.value))}
                    className="w-1/2 rounded-lg bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Timezone (IANA)
                </label>
                <input
                  type="text"
                  value={tz}
                  onChange={(e) => setTz(e.target.value)}
                  className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400" />
                Minyan Times
              </h2>
              <button
                type="button"
                onClick={addBlock}
                className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-medium transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Minyan
              </button>
            </div>

            <div className="space-y-4">
              {blocks.map((block) => {
                const isFixed = block.anchor === "fixed";
                const absOffset = Math.abs(block.offsetMinutes);
                const direction = block.offsetMinutes < 0 ? "before" : "after";

                return (
                  <div
                    key={block.id}
                    className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <label className="flex items-center gap-2 flex-1">
                        <input
                          type="checkbox"
                          checked={block.enabled}
                          onChange={(e) =>
                            updateBlock(block.id, { enabled: e.target.checked })
                          }
                          className="accent-amber-500"
                        />
                        <input
                          type="text"
                          value={block.title}
                          onChange={(e) =>
                            updateBlock(block.id, { title: e.target.value })
                          }
                          className="w-full bg-transparent border-b border-zinc-800 focus:border-amber-500 outline-none text-sm font-medium py-0.5"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => removeBlock(block.id)}
                        className="text-zinc-500 hover:text-red-400 transition"
                        aria-label="Remove minyan"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-xs text-amber-300/90 bg-amber-500/10 border border-amber-500/20 rounded-md px-2.5 py-1.5">
                      {formatRuleSentence(block)}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs text-zinc-400 mb-1">
                          Type / Anchor
                        </label>
                        <select
                          value={block.anchor}
                          onChange={(e) =>
                            updateBlock(block.id, {
                              anchor: e.target.value as ZmanAnchor,
                            })
                          }
                          className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 text-xs"
                        >
                          {Object.entries(ZMAN_LABELS).map(([k, label]) => (
                            <option key={k} value={k}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {isFixed ? (
                        <div>
                          <label className="block text-xs text-zinc-400 mb-1">
                            Clock Time
                          </label>
                          <input
                            type="time"
                            value={block.fixedTime || "07:00"}
                            onChange={(e) =>
                              updateBlock(block.id, {
                                fixedTime: e.target.value,
                              })
                            }
                            className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 text-xs"
                          />
                        </div>
                      ) : (
                        <div>
                          <label className="block text-xs text-zinc-400 mb-1">
                            Offset
                          </label>
                          <div className="flex gap-1.5">
                            <input
                              type="number"
                              min={0}
                              max={240}
                              value={absOffset}
                              onChange={(e) => {
                                const mag = Math.max(0, Number(e.target.value));
                                updateBlock(block.id, {
                                  offsetMinutes:
                                    direction === "before" ? -mag : mag,
                                });
                              }}
                              className="w-1/2 rounded-lg bg-zinc-900 border border-zinc-800 px-2 py-1.5 text-xs"
                            />
                            <select
                              value={direction}
                              onChange={(e) => {
                                const nextDir = e.target.value;
                                updateBlock(block.id, {
                                  offsetMinutes:
                                    nextDir === "before"
                                      ? -absOffset
                                      : absOffset,
                                });
                              }}
                              className="w-1/2 rounded-lg bg-zinc-900 border border-zinc-800 px-2 py-1.5 text-xs"
                            >
                              <option value="before">before</option>
                              <option value="after">after</option>
                            </select>
                          </div>
                        </div>
                      )}

                      <div>
                        <label className="block text-xs text-zinc-400 mb-1">
                          Duration (min)
                        </label>
                        <input
                          type="number"
                          min={5}
                          max={180}
                          value={block.durationMinutes}
                          onChange={(e) =>
                            updateBlock(block.id, {
                              durationMinutes: Math.max(
                                5,
                                Number(e.target.value)
                              ),
                            })
                          }
                          className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {DAY_NAMES.map((dName, idx) => {
                        const active = block.daysOfWeek.includes(idx);
                        return (
                          <button
                            key={dName}
                            type="button"
                            onClick={() => toggleDay(block.id, idx)}
                            className={`text-xs px-2.5 py-1 rounded-md border transition ${
                              active
                                ? "bg-amber-500/20 border-amber-500/60 text-amber-300"
                                : "bg-zinc-900 border-zinc-800 text-zinc-500"
                            }`}
                          >
                            {dName}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <aside className="space-y-6">
          <div className="rounded-xl border border-amber-500/30 bg-zinc-900/80 p-5 space-y-4">
            <h2 className="font-semibold">Share With Members</h2>

            <div className="space-y-1.5">
              <label className="block text-xs text-zinc-400">
                Permanent Member Page Link
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  readOnly
                  value={fullMemberUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="flex-1 min-w-0 rounded-lg bg-zinc-950 border border-zinc-800 px-2.5 py-1.5 text-[11px] font-mono text-zinc-300"
                />
                <button
                  type="button"
                  onClick={() => copyText(fullMemberUrl, "link")}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-700 hover:bg-zinc-800 text-xs transition shrink-0"
                >
                  {copiedLink ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            <Link
              href={memberPath}
              className="flex items-center justify-center gap-2 w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition"
            >
              <ExternalLink className="w-4 h-4" />
              Open Member Subscribe Page
            </Link>

            <div className="space-y-1.5 pt-2 border-t border-zinc-800">
              <label className="block text-xs text-zinc-400">
                Direct Shul .ics Feed URL
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  readOnly
                  value={fullFeedUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="flex-1 min-w-0 rounded-lg bg-zinc-950 border border-zinc-800 px-2.5 py-1.5 text-[11px] font-mono text-zinc-300"
                />
                <button
                  type="button"
                  onClick={() => copyText(fullFeedUrl, "feed")}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-700 hover:bg-zinc-800 text-xs transition shrink-0"
                >
                  {copiedFeed ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-3">
            <h2 className="font-semibold text-sm">Next 7 Days Preview</h2>
            {preview.length === 0 ? (
              <p className="text-xs text-zinc-500">
                Enable at least one minyan to preview times.
              </p>
            ) : (
              <ul className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {preview.map((ev) => {
                  const start = new Date(ev.start);
                  const end = new Date(ev.end);
                  return (
                    <li
                      key={ev.uid}
                      className="rounded-lg bg-zinc-950 border border-zinc-800/80 px-3 py-2 text-xs"
                    >
                      <div className="font-medium text-zinc-200">{ev.title}</div>
                      <div className="text-zinc-400">
                        {start.toLocaleDateString("en-US", {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                          timeZone: tz,
                        })}{" "}
                        ·{" "}
                        {start.toLocaleTimeString("en-US", {
                          hour: "numeric",
                          minute: "2-digit",
                          timeZone: tz,
                        })}{" "}
                        –{" "}
                        {end.toLocaleTimeString("en-US", {
                          hour: "numeric",
                          minute: "2-digit",
                          timeZone: tz,
                        })}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
