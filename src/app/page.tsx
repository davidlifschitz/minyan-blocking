"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Check,
  Clock,
  Copy,
  MapPin,
  Plus,
  Rss,
  Trash2,
} from "lucide-react";
import {
  CITY_PRESETS,
  DEFAULT_BLOCKS,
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

export default function HomePage() {
  const [city, setCity] = useState<string>("New York, NY");
  const [lat, setLat] = useState<number>(40.7128);
  const [lng, setLng] = useState<number>(-74.006);
  const [tz, setTz] = useState<string>("America/New_York");
  const [minhag, setMinhag] = useState<Minhag>("gra");
  const [rssUrl, setRssUrl] = useState<string>("");
  const [blocks, setBlocks] = useState<PrayerBlockConfig[]>(DEFAULT_BLOCKS);
  const [preview, setPreview] = useState<PreviewEvent[]>([]);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lat, lng, tz, city, minhag, blocks }),
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.events)) setPreview(data.events);
      })
      .catch(() => {});

    return () => controller.abort();
  }, [lat, lng, tz, city, minhag, blocks]);

  const feedPath = useMemo(() => {
    const params = new URLSearchParams({
      lat: String(lat),
      lng: String(lng),
      tz,
      city,
      minhag,
      blocks: JSON.stringify(blocks),
    });
    if (rssUrl.trim()) params.set("rss", rssUrl.trim());
    return `/api/calendar.ics?${params.toString()}`;
  }, [lat, lng, tz, city, minhag, blocks, rssUrl]);

  const fullFeedUrl = origin ? `${origin}${feedPath}` : feedPath;
  const webcalUrl = fullFeedUrl.replace(/^https?:\/\//, "webcal://");
  const googleCalUrl = `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(
    webcalUrl
  )}`;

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
      setCity("My Location");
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
        id: `block-${Date.now()}`,
        title: "Shacharis (Busy)",
        anchor: "sunrise",
        offsetMinutes: 0,
        durationMinutes: 45,
        daysOfWeek: [1, 2, 3, 4, 5],
        enabled: true,
      },
    ]);
  };

  const removeBlock = (id: string) => {
    setBlocks((prev) => prev.filter((b) => b.id !== id));
  };

  const copyUrl = async () => {
    await navigator.clipboard.writeText(fullFeedUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <main className="max-w-5xl mx-auto px-4 py-10 space-y-8">
      <header className="space-y-2">
        <div className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-amber-400 bg-amber-400/10 px-3 py-1 rounded-full">
          <Calendar className="w-3.5 h-3.5" />
          Dynamic Zmanim Calendar Blocker
        </div>
        <h1 className="text-3xl font-bold tracking-tight">Minyan Blocking</h1>
        <p className="text-zinc-400 max-w-2xl">
          Generate a live, auto-updating <code className="text-zinc-200">.ics</code>{" "}
          calendar feed that blocks off your Google Calendar, Apple Calendar, or
          Outlook for davening—automatically adjusting for timezone, season, and
          minhag.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 space-y-6">
          {/* Location & Minhag */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold flex items-center gap-2">
                <MapPin className="w-4 h-4 text-amber-400" />
                Location & Minhag
              </h2>
              <button
                type="button"
                onClick={handleGeolocate}
                className="text-xs px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition"
              >
                Use My Location
              </button>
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
                  Minhag / Calculation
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

          {/* Prayer Blocks */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400" />
                Davening Blocks
              </h2>
              <button
                type="button"
                onClick={addBlock}
                className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-medium transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Block
              </button>
            </div>

            <div className="space-y-4">
              {blocks.map((block) => (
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
                      aria-label="Remove block"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs text-zinc-400 mb-1">
                        Anchor Zman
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

                    <div>
                      <label className="block text-xs text-zinc-400 mb-1">
                        Offset (min, e.g. -15)
                      </label>
                      <input
                        type="number"
                        value={block.offsetMinutes}
                        onChange={(e) =>
                          updateBlock(block.id, {
                            offsetMinutes: Number(e.target.value),
                          })
                        }
                        className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 text-xs"
                      />
                    </div>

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
                            durationMinutes: Number(e.target.value),
                          })
                        }
                        className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {DAY_NAMES.map((name, idx) => {
                      const active = block.daysOfWeek.includes(idx);
                      return (
                        <button
                          key={name}
                          type="button"
                          onClick={() => toggleDay(block.id, idx)}
                          className={`text-xs px-2.5 py-1 rounded-md border transition ${
                            active
                              ? "bg-amber-500/20 border-amber-500/60 text-amber-300"
                              : "bg-zinc-900 border-zinc-800 text-zinc-500"
                          }`}
                        >
                          {name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Optional Shul RSS */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-3">
            <h2 className="font-semibold flex items-center gap-2">
              <Rss className="w-4 h-4 text-amber-400" />
              Local Shul RSS Feed (Optional)
            </h2>
            <p className="text-xs text-zinc-400">
              Paste your shul&apos;s RSS feed URL to merge upcoming minyanim into
              your calendar feed.
            </p>
            <input
              type="url"
              placeholder="https://yourshul.org/feed.xml"
              value={rssUrl}
              onChange={(e) => setRssUrl(e.target.value)}
              className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm"
            />
          </div>
        </section>

        {/* Subscribe & Preview */}
        <aside className="space-y-6">
          <div className="rounded-xl border border-amber-500/30 bg-zinc-900/80 p-5 space-y-4">
            <h2 className="font-semibold">Subscribe to Calendar</h2>

            <div className="space-y-2">
              <a
                href={googleCalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full text-center py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition"
              >
                Add to Google Calendar
              </a>
              <a
                href={webcalUrl}
                className="block w-full text-center py-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-medium text-sm transition"
              >
                Open in Apple Calendar / Outlook
              </a>
              <button
                type="button"
                onClick={copyUrl}
                className="w-full inline-flex items-center justify-center gap-2 py-2 rounded-lg border border-zinc-700 hover:bg-zinc-800 text-xs text-zinc-300 transition"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Copied .ics URL
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy .ics Subscription URL
                  </>
                )}
              </button>
            </div>

            <p className="text-[11px] text-zinc-400 leading-relaxed">
              Events are marked <code className="text-zinc-300">TRANSP:OPAQUE</code>{" "}
              and <code className="text-zinc-300">BUSY</code> so calendars block
              the time automatically.
            </p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-3">
            <h2 className="font-semibold text-sm">Next 7 Days Preview</h2>
            {preview.length === 0 ? (
              <p className="text-xs text-zinc-500">
                Enable at least one block to preview times.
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
