import Link from "next/link";
import { ArrowLeft, Building2, Calendar, Clock, MapPin } from "lucide-react";
import { ConnectButtons } from "@/components/ConnectButtons";
import { decodeShulConfig } from "@/lib/encoding";
import { formatRuleSentence, generateZmanimEvents } from "@/lib/zmanim";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default async function ShulMemberPage({
  params,
}: {
  params: Promise<{ c: string }>;
}) {
  const { c } = await params;
  const config = decodeShulConfig(c);

  if (!config) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-16 space-y-6 text-center">
        <h1 className="text-2xl font-bold">Invalid Shul Link</h1>
        <p className="text-sm text-zinc-400">
          This Zman Block shul link is malformed or incomplete. Ask your gabbai
          for a fresh link, or create a new schedule.
        </p>
        <div className="flex justify-center gap-3">
          <Link
            href="/"
            className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-sm font-medium transition"
          >
            Go Home
          </Link>
          <Link
            href="/shul"
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-sm font-semibold transition"
          >
            Create Shul Schedule
          </Link>
        </div>
      </main>
    );
  }

  const upcomingEvents = generateZmanimEvents({
    lat: config.lat,
    lng: config.lng,
    tz: config.tz,
    city: config.name,
    minhag: config.minhag,
    blocks: config.blocks,
    pastDays: 0,
    days: 7,
    uidPrefix: "shul",
  });

  const activeBlocks = config.blocks.filter((b) => b.enabled);
  const feedPath = `/api/shul.ics?c=${encodeURIComponent(c)}`;

  return (
    <main className="max-w-5xl mx-auto px-4 py-10 space-y-8">
      <div className="flex items-center justify-between border-b border-zinc-800/80 pb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Zman Block
        </Link>
        <Link
          href="/shul"
          className="text-xs text-amber-400 hover:underline font-medium"
        >
          Publish your own shul
        </Link>
      </div>

      <header className="space-y-2">
        <div className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-amber-400 bg-amber-400/10 px-3 py-1 rounded-full">
          <Building2 className="w-3.5 h-3.5" />
          Shul Minyan Schedule
        </div>
        <h1 className="text-3xl font-bold tracking-tight">{config.name}</h1>
        <p className="text-sm text-zinc-400 flex items-center gap-2">
          <MapPin className="w-4 h-4 text-zinc-500" />
          {config.city || `${config.lat}, ${config.lng}`} · {config.tz} ·{" "}
          {config.minhag.toUpperCase()}
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 space-y-6">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-4">
            <h2 className="font-semibold flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-400" />
              Minyan Rules
            </h2>

            {activeBlocks.length === 0 ? (
              <p className="text-xs text-zinc-500">
                No active minyanim configured.
              </p>
            ) : (
              <ul className="space-y-3">
                {activeBlocks.map((block) => (
                  <li
                    key={block.id}
                    className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3.5 space-y-1.5"
                  >
                    <div className="font-medium text-sm text-zinc-100">
                      {formatRuleSentence(block)}
                    </div>
                    <div className="text-xs text-zinc-400">
                      Days:{" "}
                      {block.daysOfWeek.map((d) => DAY_NAMES[d]).join(", ")}
                      {!block.daysOfWeek.includes(6)
                        ? " (skips Shabbos & Yom Tov)"
                        : ""}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-3">
            <h2 className="font-semibold flex items-center gap-2 text-sm">
              <Calendar className="w-4 h-4 text-amber-400" />
              Next 7 Days
            </h2>
            {upcomingEvents.length === 0 ? (
              <p className="text-xs text-zinc-500">
                No upcoming minyanim in the next 7 days.
              </p>
            ) : (
              <ul className="space-y-2">
                {upcomingEvents.map((ev) => (
                  <li
                    key={ev.uid}
                    className="rounded-lg bg-zinc-950 border border-zinc-800/80 px-3 py-2 text-xs flex items-center justify-between gap-2"
                  >
                    <span className="font-medium text-zinc-200">
                      {ev.title}
                    </span>
                    <span className="text-zinc-400">
                      {ev.start.toLocaleDateString("en-US", {
                        weekday: "short",
                        month: "short",
                        day: "numeric",
                        timeZone: config.tz,
                      })}{" "}
                      ·{" "}
                      {ev.start.toLocaleTimeString("en-US", {
                        hour: "numeric",
                        minute: "2-digit",
                        timeZone: config.tz,
                      })}{" "}
                      –{" "}
                      {ev.end.toLocaleTimeString("en-US", {
                        hour: "numeric",
                        minute: "2-digit",
                        timeZone: config.tz,
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <aside className="space-y-6">
          <div className="rounded-xl border border-amber-500/30 bg-zinc-900/80 p-5 space-y-4">
            <h2 className="font-semibold">Add Shul to Your Calendar</h2>
            <ConnectButtons feedPath={feedPath} calendarName={config.name} />
          </div>
        </aside>
      </div>
    </main>
  );
}
