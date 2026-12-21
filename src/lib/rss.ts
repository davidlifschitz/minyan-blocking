import { CalendarEventItem } from "./zmanim";

function extractTag(block: string, tag: string): string {
  const regex = new RegExp(
    `<${tag}[^>]*>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?<\\/${tag}>`,
    "i"
  );
  const match = block.match(regex);
  return match ? match[1].trim() : "";
}

function stripHtml(text: string): string {
  return text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export async function fetchShulRssEvents(
  rssUrl: string
): Promise<CalendarEventItem[]> {
  if (!rssUrl) return [];

  try {
    const res = await fetch(rssUrl, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return [];

    const xml = await res.text();
    const itemMatches = xml.match(/<item[\s\S]*?<\/item>/gi) ?? [];
    const events: CalendarEventItem[] = [];

    for (let i = 0; i < Math.min(itemMatches.length, 50); i++) {
      const item = itemMatches[i];
      const title = stripHtml(extractTag(item, "title"));
      const description = stripHtml(extractTag(item, "description"));
      const pubDateRaw =
        extractTag(item, "pubDate") || extractTag(item, "dc:date");
      const guid = extractTag(item, "guid") || `rss-${i}-${title.slice(0, 20)}`;

      if (!title || !pubDateRaw) continue;
      const start = new Date(pubDateRaw);
      if (Number.isNaN(start.getTime())) continue;

      const end = new Date(start.getTime() + 30 * 60_000);
      events.push({
        uid: `${guid.replace(/[^a-zA-Z0-9@.-]/g, "")}@shul-rss.minyan-blocking`,
        title: `[Shul] ${title}`,
        description: description || "Imported from Shul RSS feed",
        start,
        end,
      });
    }

    return events;
  } catch {
    return [];
  }
}
