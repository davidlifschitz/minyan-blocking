// Rebuilds src/data/shuls.json from OpenStreetMap (© OpenStreetMap contributors, ODbL).
// Usage: node scripts/build-shuls.mjs [saved-overpass-response.json]
import fs from "node:fs";

const QUERY =
  "[out:json][timeout:180];nwr[amenity=place_of_worship][religion=jewish];out center tags;";

async function load() {
  if (process.argv[2]) return JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
  const res = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: { "User-Agent": "zman-block/1.0" },
    body: new URLSearchParams({ data: QUERY }),
  });
  if (!res.ok) throw new Error(`Overpass returned ${res.status}`);
  return res.json();
}

const NOT_A_SHUL = /messianic|yeshua|yahweh|jehovah|museum|former /i;
const { elements, remark } = await load();
if (remark || elements.length < 5000) {
  throw new Error(`Incomplete Overpass result (${elements.length}): ${remark ?? ""}`);
}

const shuls = [];
for (const el of elements) {
  const t = el.tags;
  const name = t.name?.trim();
  if (!name || NOT_A_SHUL.test(`${name} ${t["name:en"] ?? ""} ${t.denomination ?? ""}`)) continue;
  if (/^(closed|off)$/i.test(t.service_times ?? "")) continue;
  const site = t.website || t["contact:website"] || "";
  shuls.push({
    id: `${el.type[0]}${el.id}`,
    name,
    ...(t["name:en"] && t["name:en"] !== name ? { nameEn: t["name:en"] } : {}),
    lat: Number((el.lat ?? el.center.lat).toFixed(5)),
    lng: Number((el.lon ?? el.center.lon).toFixed(5)),
    address: [
      [t["addr:housenumber"], t["addr:street"]].filter(Boolean).join(" "),
      t["addr:city"],
      t["addr:state"],
    ]
      .filter(Boolean)
      .join(", "),
    ...(t.denomination ? { denomination: t.denomination.replace(/_/g, " ") } : {}),
    ...(/^https?:\/\//i.test(site) ? { website: site } : {}),
  });
}
shuls.sort((a, b) => a.id.localeCompare(b.id));
fs.writeFileSync(
  new URL("../src/data/shuls.json", import.meta.url),
  "[\n" + shuls.map((s) => JSON.stringify(s)).join(",\n") + "\n]\n"
);
console.log(`Wrote ${shuls.length} shuls`);
