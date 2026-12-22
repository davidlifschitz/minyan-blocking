"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Building2,
  Calendar,
  Clock,
  MapPin,
  Plus,
  Rss,
  Trash2,
} from "lucide-react";
import { ConnectButtons } from "@/components/ConnectButtons";
import { MinyanFinder } from "@/components/MinyanFinder";
import { decodeShulConfig, extractShulCode } from "@/lib/encoding";
import {
  CITY_PRESETS,
  DEFAULT_BLOCKS,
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

export default function HomePage() {
  const [city, setCity] = useState<string>("New York, NY");
  const [lat, setLat] = useState<number>(40.7128);
  const [lng, setLng] = useState<number>(-74.006);
  const [tz, setTz] = useState<string>("America/New_York");
  const [minhag, setMinhag] = useState<Minhag>("gra");
  const [shulInput, setShulInput] = useState<string>("");
  const [rssUrl, setRssUrl] = useState<string>("");
  const [blocks, setBlocks] = useState<PrayerBlockConfig[]>(DEFAULT_BLOCKS);
  const [preview, setPreview] = useState<PreviewEvent[]>([]);
  const [geoStatus, setGeoStatus] = useState<string>("");

  const shulCode = useMemo(() => extractShulCode(shulInput) || "", [shulInput]);
  const decodedShul = useMemo(
    () => (shulCode ? decodeShulConfig(shulCode) : null),
    [shulCode]
  );

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lat,
        lng,
        tz,
        city,
        minhag,
        blocks,
        shul: decodedShul ? shulCode : "",
      }),
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.events)) setPreview(data.events);
      })
      .catch(() => {});

    return () => controller.abort();
  }, [lat, lng, tz, city, minhag, blocks, shulCode, decodedShul]);

  const feedPath = useMemo(() => {
    const params = new URLSearchParams({
      lat: String(lat),
      lng: String(lng),
      tz,
      city,
      minhag,
      blocks: JSON.stringify(blocks),
    });
    if (decodedShul && shulCode) params.set("shul", shulCode);
    if (rssUrl.trim()) params.set("rss", rssUrl.trim());
    return `/api/calendar.ics?${params.toString()}`;
  }, [lat, lng, tz, city, minhag, blocks, shulCode, decodedShul, rssUrl]);

  const handlePresetChange = (presetName: string) => {
    const found = CITY_PRESETS.find((c) => c.name === presetName);
    if (!found) return;
    setCity(found.name);
    setLat(found.lat);
    setLng(found.lng);
    setTz(found.tz);
    setGeoStatus("");
  };

  const handleGeolocate = () => {
    if (!navigator.geolocation) {
      setGeoStatus("Geolocation is not supported by your browser.");
      return;
    }
    setGeoStatus("Detecting location...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(Number(pos.coords.latitude.toFixed(4)));
        setLng(Number(pos.coords.longitude.toFixed(4)));
        setTz(Intl.DateTimeFormat().resolvedOptions().timeZone);
        setCity("My Location");
        setGeoStatus("");
      },
      () => {
        setGeoStatus("Unable to retrieve location. Enter coordinates manually.");
      }
    );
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
        id: `tefillah-${Date.now()}`,
        title: "Mincha",
        anchor: "sunset",
        offsetMinutes: -15,
        durationMinutes: 20,
        daysOfWeek: [1, 2, 3, 4, 5],
        enabled: true,
      },
    ]);
  };

  // A specific minyan replaces the generic starter rule for the same tefillah.
  const addMinyan = (minyan: PrayerBlockConfig, tefillah: string) => {
    setBlocks((prev) => [
      minyan,
      ...prev.map((b) =>
        !b.place && b.title.trim().toLowerCase() === tefillah.toLowerCase()
          ? { ...b, enabled: false }
          : b
      ),
    ]);
  };

  const removeBlock = (id: string) => {
    setBlocks((prev) => prev.filter((b) => b.id !== id));
  };

  return (
    <main className="max-w-5xl mx-auto px-4 py-10 space-y-8">
      <nav className="flex items-center justify-between border-b border-zinc-800/80 pb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2 font-bold text-lg tracking-tight"
        >
          <Calendar className="w-5 h-5 text-amber-400" />
          Zman Block
        </Link>
        <Link
          href="/shul"
          className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 transition"
        >
          <Building2 className="w-3.5 h-3.5 text-amber-400" />
          For Shuls (Gabbai Mode)
        </Link>
      </nav>

      <header className="space-y-4">
        <div className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-amber-400 bg-amber-400/10 px-3 py-1 rounded-full">
          <Calendar className="w-3.5 h-3.5" />
          Zman Block
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight max-w-3xl">
          Zman Block keeps your davening times free on your work calendar
          automatically.
        </h1>
        <p className="text-zinc-300 max-w-3xl text-base leading-relaxed">
          Connect Google, Outlook or Apple Calendar, pick your location or shul,
          and set a simple rule for each tefillah, like &ldquo;Mincha 15 minutes
          before shekia, for 20 minutes.&rdquo;
        </p>
        <p className="text-zinc-400 max-w-3xl text-sm leading-relaxed">
          Zman Block updates your calendar every day as sunset changes, so
          you&apos;re always marked busy at the right time. Colleagues can&apos;t
          book over your tefillos, and you never have to adjust anything.
        </p>

        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-zinc-200">
            <span className="font-semibold text-amber-300">For shuls:</span>{" "}
            publish your minyan times once, and all members get the up-to-date
            schedule on their calendars.
          </p>
          <Link
            href="/shul"
            className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 transition shrink-0"
          >
            <Building2 className="w-3.5 h-3.5" />
            Publish Shul Schedule
          </Link>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 space-y-6">
          <MinyanFinder
            lat={lat}
            lng={lng}
            tz={tz}
            city={city}
            blocks={blocks}
            onAdd={addMinyan}
            onRemove={removeBlock}
          />

          {/* Location & Minhag */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold flex items-center gap-2">
                <MapPin className="w-4 h-4 text-amber-400" />
                Location &amp; Minhag
              </h2>
              <button
                type="button"
                onClick={handleGeolocate}
                className="text-xs px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition"
              >
                Use My Location
              </button>
            </div>

            {geoStatus && (
              <p className="text-xs text-amber-300">{geoStatus}</p>
            )}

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

          {/* Per-Tefillah Rule Editor */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400" />
                Tefillah Rules
              </h2>
              <button
                type="button"
                onClick={addBlock}
                className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-medium transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Tefillah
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
                    className={`rounded-lg border p-4 space-y-3 transition ${
                      block.enabled
                        ? "border-zinc-700 bg-zinc-950/80"
                        : "border-zinc-800/70 bg-zinc-950/40 opacity-75"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <label className="flex items-center gap-2.5 flex-1">
                        <input
                          type="checkbox"
                          checked={block.enabled}
                          onChange={(e) =>
                            updateBlock(block.id, { enabled: e.target.checked })
                          }
                          className="accent-amber-500 w-4 h-4"
                        />
                        <input
                          type="text"
                          value={block.title}
                          onChange={(e) =>
                            updateBlock(block.id, { title: e.target.value })
                          }
                          className="w-full bg-transparent border-b border-zinc-800 focus:border-amber-500 outline-none text-sm font-semibold py-0.5"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => removeBlock(block.id)}
                        className="text-zinc-500 hover:text-red-400 transition"
                        aria-label="Remove rule"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-xs text-amber-300/90 bg-amber-500/10 border border-amber-500/20 rounded-md px-2.5 py-1.5">
                      {formatRuleSentence(block)}
                    </p>
                    {block.place && (
                      <p className="flex items-center gap-1.5 text-xs text-zinc-400">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        Times follow {block.place.name} ({block.place.tz})
                      </p>
                    )}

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

                      {isFixed ? (
                        <div>
                          <label className="block text-xs text-zinc-400 mb-1">
                            Fixed Time
                          </label>
                          <input
                            type="time"
                            value={block.fixedTime || "07:30"}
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
                            Offset (minutes before/after)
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

                    <div className="flex flex-wrap items-center justify-between gap-2">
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
                      {!block.daysOfWeek.includes(6) && (
                        <span className="text-[11px] text-zinc-500">
                          Skips Shabbos &amp; Yom Tov
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Optional Shul Link or RSS */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-4">
            <div className="space-y-2">
              <h2 className="font-semibold flex items-center gap-2 text-sm">
                <Building2 className="w-4 h-4 text-amber-400" />
                Pick a Shul (Optional)
              </h2>
              <p className="text-xs text-zinc-400">
                Paste a Zman Block shul link (
                <code className="text-zinc-300">/s/...</code>) to include your
                shul&apos;s minyan schedule in your personal feed, or{" "}
                <Link
                  href="/shul"
                  className="text-amber-400 hover:underline font-medium"
                >
                  create a shul schedule
                </Link>
                .
              </p>
              <input
                type="text"
                placeholder="Paste /s/... shul link or encoded config"
                value={shulInput}
                onChange={(e) => setShulInput(e.target.value)}
                className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm"
              />
              {shulInput.trim() && (
                <p
                  className={`text-xs ${
                    decodedShul ? "text-emerald-400" : "text-red-400"
                  }`}
                >
                  {decodedShul
                    ? `Included shul: ${decodedShul.name} (${decodedShul.blocks.filter((b) => b.enabled).length} minyan rules)`
                    : "Could not parse shul link or code."}
                </p>
              )}
            </div>

            <div className="border-t border-zinc-800 pt-4 space-y-2">
              <h3 className="font-medium flex items-center gap-2 text-xs text-zinc-300">
                <Rss className="w-3.5 h-3.5 text-amber-400" />
                Legacy Shul RSS Feed (Optional)
              </h3>
              <input
                type="url"
                placeholder="https://yourshul.org/feed.xml"
                value={rssUrl}
                onChange={(e) => setRssUrl(e.target.value)}
                className="w-full rounded-lg bg-zinc-950 border border-zinc-800 px-3 py-2 text-xs"
              />
            </div>
          </div>
        </section>

        {/* Subscribe & Preview */}
        <aside className="space-y-6">
          <div className="rounded-xl border border-amber-500/30 bg-zinc-900/80 p-5 space-y-4">
            <h2 className="font-semibold">Connect Your Calendar</h2>
            <ConnectButtons feedPath={feedPath} calendarName="Zman Block" />
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-3">
            <h2 className="font-semibold text-sm">Next 7 Days Preview</h2>
            {preview.length === 0 ? (
              <p className="text-xs text-zinc-500">
                Enable at least one tefillah rule to preview times.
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
