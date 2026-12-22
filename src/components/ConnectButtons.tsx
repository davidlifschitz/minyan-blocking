"use client";

import { useEffect, useState } from "react";
import { Calendar, Check, Copy, ExternalLink } from "lucide-react";

interface ConnectButtonsProps {
  feedPath: string;
  calendarName?: string;
}

export function ConnectButtons({
  feedPath,
  calendarName = "Zman Block",
}: ConnectButtonsProps) {
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const fullFeedUrl = origin ? `${origin}${feedPath}` : feedPath;
  const webcalUrl = fullFeedUrl.replace(/^https?:\/\//, "webcal://");

  const googleCalUrl = `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(
    webcalUrl
  )}`;
  const outlookLiveUrl = `https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(
    fullFeedUrl
  )}&name=${encodeURIComponent(calendarName)}`;
  const outlookOfficeUrl = `https://outlook.office.com/calendar/0/addfromweb?url=${encodeURIComponent(
    fullFeedUrl
  )}&name=${encodeURIComponent(calendarName)}`;

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(fullFeedUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be unavailable in insecure contexts
    }
  };

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <a
          href={googleCalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition"
        >
          <Calendar className="w-4 h-4" />
          Connect Google Calendar
        </a>

        <a
          href={outlookOfficeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-medium text-sm transition"
        >
          <ExternalLink className="w-4 h-4 text-sky-400" />
          Connect Outlook (Office 365 / Work)
        </a>

        <a
          href={outlookLiveUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-medium text-sm transition"
        >
          <ExternalLink className="w-4 h-4 text-sky-300" />
          Connect Outlook.com (Personal)
        </a>

        <a
          href={webcalUrl}
          className="flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-medium text-sm transition"
        >
          <Calendar className="w-4 h-4 text-zinc-300" />
          Connect Apple Calendar
        </a>
      </div>

      <div className="pt-1 space-y-1.5">
        <label className="block text-[11px] text-zinc-400">
          Raw .ics subscription URL
        </label>
        <div className="flex gap-1.5">
          <input
            type="text"
            readOnly
            value={fullFeedUrl}
            onFocus={(e) => e.currentTarget.select()}
            className="flex-1 min-w-0 rounded-lg bg-zinc-950 border border-zinc-800 px-2.5 py-1.5 text-[11px] text-zinc-300 font-mono"
          />
          <button
            type="button"
            onClick={copyUrl}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-700 hover:bg-zinc-800 text-xs text-zinc-200 transition shrink-0"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copy
              </>
            )}
          </button>
        </div>
      </div>

      <p className="text-[11px] text-zinc-400 leading-relaxed">
        Events are marked <code className="text-zinc-300">TRANSP:OPAQUE</code>{" "}
        and <code className="text-zinc-300">BUSY</code> and refresh
        automatically as sunset changes.
      </p>
    </div>
  );
}
